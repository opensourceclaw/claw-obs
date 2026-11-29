/**
 * claw-obs v2.5.0 — OpenClaw Plugin Entry Point (modern definePluginEntry interface)
 *
 * Wraps AlertEngine (alerting) and MetricsAggregator (metrics) capabilities.
 */

import { Type } from "@sinclair/typebox";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

import { AlertEngine, type AlertRule, type AlertEvent, type AlertStats } from "../src/alerting/engine";
import { MetricsAggregator, type ComponentMetrics, type DashboardData } from "../src/metrics/aggregator";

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
  return {
    content: [{ type: "text", text: JSON.stringify(payload ?? {}) }],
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
