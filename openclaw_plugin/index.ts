/**
 * claw-obs v2.5.0 — OpenClaw Plugin Entry Point (modern definePluginEntry interface)
 *
 * Wraps AlertEngine (alerting) and MetricsAggregator (metrics) capabilities.
 */

import { Type } from "@sinclair/typebox";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

import { AlertEngine, type AlertRule, type AlertEvent, type AlertStats } from "../src/alerting/engine";
import { MetricsAggregator, type ComponentMetrics, type DashboardData } from "../src/metrics/aggregator";
import {
  computeBehaviorMetrics,
  type BehaviorMetrics,
  type ToolCallRecord,
} from "../src/metrics/behavior";
import { detectSnowball } from "../src/obs/anomaly/behavior";
import { detectStall, stallSuspectedEvent, type StallInput, type StallOptions, type StallSuspectedEvent } from "../src/process/stall";
import { evaluateBudget, type BudgetExceededEvent, type ResourceBudget, type ResourceUsage } from "../src/process/budget";
import {
  defaultProcessEventStreamPath,
  readProcessEvents,
  type ProcessEvent,
} from "../src/process/event_stream";

// Lazy shared engine instances.
let alerting: AlertEngine | null = null;
let metrics: MetricsAggregator | null = null;
function engines(): { alerting: AlertEngine; metrics: MetricsAggregator } {
  if (!alerting) alerting = new AlertEngine();
  if (!metrics) metrics = new MetricsAggregator();
  return { alerting, metrics };
}

/**
 * Test-only: reset the shared engine singletons so each test starts clean.
 */
export function __resetForTests(): void {
  if (alerting) {
    alerting.reset();
  }
  metrics = null;
}

export type { AlertRule, AlertEvent, AlertStats, ComponentMetrics, DashboardData };

/**
 * Registers the observability tools on the given plugin API.
 * Extracted so tests can drive registration with a mock API.
 */

/**
 * OpenClaw 2026.11.5 validates every plugin tool result as MCP content blocks:
 * `result.content` MUST be an array. A bare execute() return is dropped by the
 * marshaller (content: undefined). Same contract as claw-mem's toToolResult().
 */
export function toToolResult(payload: unknown): {
  content: Array<{ type: "text"; text: string }>;
} {
  // `null` is a meaningful observation result (e.g. evaluateBudget: no limit
  // declared / nothing exceeded — honesty contract §13.6) and must survive as
  // JSON `null`, not be coerced to `{}`. Only `undefined` maps to `{}`.
  return {
    content: [{ type: "text", text: JSON.stringify(payload === undefined ? {} : payload) }],
  };
}

export function registerTools(api: {
  registerTool(tool: Record<string, unknown>): void;
}): void {
  const { alerting, metrics } = engines();

  api.registerTool({
    name: "obs_add_alert_rule",
    description: "Register an alert rule (metric/threshold/comparison/severity).",
    parameters: Type.Object({
      rule: Type.Object({}),
    }),
    async execute(_id, params: { rule: AlertRule }) {
      alerting.addRule(params.rule);
      return toToolResult({ ok: true, ruleId: params.rule.id });
    },
  });

  api.registerTool({
    name: "obs_evaluate_alerts",
    description: "Evaluate all alert rules against a metric value and return fired alert events.",
    parameters: Type.Object({
      metric: Type.String({ description: "Metric name" }),
      value: Type.Number({ description: "Metric value" }),
    }),
    async execute(_id, params: { metric: string; value: number }) {
      return toToolResult(alerting.evaluate(params.metric, params.value));
    },
  });

  api.registerTool({
    name: "obs_alert_stats",
    description: "Return alert statistics (total, bySeverity, lastAlertAt).",
    parameters: Type.Object({}),
    async execute() {
      return toToolResult(alerting.getStats());
    },
  });

  api.registerTool({
    name: "obs_collect_metrics",
    description: "Record a metrics sample for a component.",
    parameters: Type.Object({
      component: Type.String({ description: "Component name" }),
      metrics: Type.Record(Type.String(), Type.Number()),
    }),
    async execute(_id, params: { component: string; metrics: Record<string, number> }) {
      metrics.collect(params.component, params.metrics);
      return toToolResult({ ok: true, component: params.component });
    },
  });

  api.registerTool({
    name: "obs_aggregate_metrics",
    description: "Return min/max/avg aggregates across collected metric samples.",
    parameters: Type.Object({}),
    async execute() {
      return toToolResult(metrics.aggregate());
    },
  });

  api.registerTool({
    name: "obs_export_dashboard",
    description: "Export the full metrics dashboard (components, aggregates, trends).",
    parameters: Type.Object({}),
    async execute() {
      return toToolResult(metrics.exportDashboard());
    },
  });

  // ── v11.8.0 WI-10: close the 5 unreachable capabilities (tool shells only; no algorithm changes) ──

  api.registerTool({
    name: "obs_detect_stall",
    description:
      "Detect progress-stall suspicion over constructed window observations (repeated error signature / no-new-files token burn / stage duration p95). Returns stall-suspected events — observation only, never a gate.",
    parameters: Type.Object({
      input: Type.Object({
        runId: Type.String({ description: "Run identifier" }),
        windows: Type.Array(
          Type.Object({
            id: Type.String({ description: "Window id" }),
            substage: Type.String({ description: "Substage name" }),
            start: Type.Number({ description: "Window start (ms epoch)" }),
            end: Type.Number({ description: "Window end (ms epoch)" }),
            errorSignatures: Type.Optional(
              Type.Array(Type.String(), { description: "Error signatures observed in this window" })
            ),
            filesTouched: Type.Optional(
              Type.Array(Type.String(), { description: "Distinct files touched in this window" })
            ),
            tokensUsed: Type.Optional(Type.Number({ description: "Tokens consumed in this window" })),
          }),
          { description: "Host-reported window observations" }
        ),
        stageDurationBaselineMs: Type.Optional(
          Type.Record(Type.String(), Type.Array(Type.Number()), {
            description: "Historical stage durations (ms) per substage (p95 baseline)",
          })
        ),
      }),
      options: Type.Optional(
        Type.Object({
          thresholds: Type.Optional(
            Type.Object({
              repeatErrorCount: Type.Optional(Type.Number()),
              errorLookbackWindows: Type.Optional(Type.Number()),
              noProgressWindows: Type.Optional(Type.Number()),
              durationP95Multiplier: Type.Optional(Type.Number()),
              minBaselineSamples: Type.Optional(Type.Number()),
            })
          ),
        })
      ),
    }),
    async execute(_id, params: { input: StallInput; options?: StallOptions }) {
      const findings = detectStall(params.input, params.options);
      return toToolResult(findings.map(stallSuspectedEvent) as StallSuspectedEvent[]);
    },
  });

  api.registerTool({
    name: "obs_evaluate_budget",
    description:
      "Evaluate run resource usage against a declared budget (tokens / wallClockMs / cost). Returns a budget-exceeded event with actual/limit/ratio, or null when no limit is declared or nothing is exceeded — never fabricated numbers.",
    parameters: Type.Object({
      runId: Type.String({ description: "Run identifier" }),
      usage: Type.Object({
        tokens: Type.Optional(Type.Number()),
        wallClockMs: Type.Optional(Type.Number()),
        cost: Type.Optional(Type.Number()),
      }),
      budget: Type.Object({
        tokens: Type.Optional(Type.Number()),
        wallClockMs: Type.Optional(Type.Number()),
        cost: Type.Optional(Type.Number()),
      }),
      at: Type.Number({ description: "ms epoch supplied by the caller" }),
    }),
    async execute(
      _id,
      params: { runId: string; usage: ResourceUsage; budget: ResourceBudget; at: number }
    ) {
      return toToolResult(evaluateBudget(params.runId, params.usage, params.budget, params.at));
    },
  });

  api.registerTool({
    name: "obs_process_events",
    description:
      "Read process events (stall-suspected / budget-exceeded) from the local JSONL stream. Read-only; a missing or empty stream returns an empty array (never an error, never null).",
    parameters: Type.Object({
      projectRoot: Type.String({
        description: "Project root; reads <projectRoot>/.claw-obs/process-events.jsonl",
      }),
      streamPath: Type.Optional(
        Type.String({ description: "Explicit stream file path (overrides the projectRoot default)" })
      ),
    }),
    async execute(_id, params: { projectRoot: string; streamPath?: string }) {
      const explicit = typeof params.streamPath === "string" ? params.streamPath.trim() : "";
      if (explicit !== "") {
        return toToolResult(readProcessEvents(explicit) as ProcessEvent[]);
      }
      const root = typeof params.projectRoot === "string" ? params.projectRoot.trim() : "";
      if (root === "") return toToolResult([] as ProcessEvent[]);
      return toToolResult(readProcessEvents(defaultProcessEventStreamPath(root)) as ProcessEvent[]);
    },
  });

  api.registerTool({
    name: "obs_behavior_metrics",
    description:
      "Derive process behavior metrics (exploration/repeat-edit/verify-density) per substage window from tool-call records. Pure observation.",
    parameters: Type.Object({
      records: Type.Array(
        Type.Object({
          tool: Type.String({ description: "Host tool name (verbatim)" }),
          target: Type.Optional(Type.String({ description: "Edit target for write-class calls" })),
          substage: Type.Optional(Type.String({ description: "Window key; missing → 'unknown'" })),
          timestamp: Type.Number({ description: "ms epoch" }),
        }),
        { description: "Tool-call records of the buffered window(s)" }
      ),
    }),
    async execute(_id, params: { records: ToolCallRecord[] }) {
      return toToolResult(computeBehaviorMetrics(params.records) as BehaviorMetrics[]);
    },
  });

  api.registerTool({
    name: "obs_detect_snowball",
    description:
      "Evaluate composite snowball-early-warning rules (thrash-high AND verify-low) over tool-call records. Returns alert events only — advisory signal.",
    parameters: Type.Object({
      records: Type.Array(
        Type.Object({
          tool: Type.String(),
          target: Type.Optional(Type.String()),
          substage: Type.Optional(Type.String()),
          timestamp: Type.Number(),
        }),
        { description: "Tool-call records of the buffered window(s)" }
      ),
      ruleIdSuffix: Type.Optional(
        Type.String({ description: "Per-substage dedup suffix (rule-id convention)" })
      ),
    }),
    async execute(_id, params: { records: ToolCallRecord[]; ruleIdSuffix?: string }) {
      return toToolResult(detectSnowball(params.records, alerting, { ruleIdSuffix: params.ruleIdSuffix }));
    },
  });
}

export default definePluginEntry({
  id: "claw-obs",
  name: "Claw Observability Module",
  description: "Observability platform — alerting, metrics aggregation, anomaly detection",
  register(api) {
    registerTools(api);

    api.registerService({
      id: "claw-obs",
      start: async () => {},
      stop: async () => {
        engines().alerting.reset();
      },
    });
  },
});
