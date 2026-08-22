/**
 * claw-obs v2.3.0 — pi agent Runtime Plugin Entry
 *
 * Wraps the 6 observability tools as pi agent AgentTool definitions.
 * Executes via AlertEngine + MetricsAggregator (src source), the same
 * business path the OpenClaw plugin uses.
 */

import type { AgentTool, AgentToolResult } from "@earendil-works/pi-agent-core";
import { Type } from "@sinclair/typebox";
import { AlertEngine } from "../src/alerting/engine";
import { MetricsAggregator } from "../src/metrics/aggregator";

const alerts = new AlertEngine();
const metrics = new MetricsAggregator();

// ── Run helper ───────────────────────────────────────────────────────────
async function run<T>(fn: () => T): Promise<AgentToolResult<T>> {
  try {
    const result = fn();
    return { content: [{ type: "text", text: JSON.stringify(result ?? {}) }], details: {} as T };
  } catch (e) {
    return {
      content: [{ type: "text", text: JSON.stringify({ error: String(e) }) }],
      details: {} as T,
    };
  }
}

// ── Tool definitions ─────────────────────────────────────────────────────

export const obsTools: AgentTool[] = [
  {
    name: "obs_add_alert_rule",
    label: "Add Alert Rule",
    description: "Add an alert rule to the alert engine",
    parameters: Type.Object({
      rule: Type.Object({
        id: Type.String({ description: "Rule ID" }),
        metric: Type.String({ description: "Metric name" }),
        threshold: Type.Number({ description: "Threshold value" }),
        comparison: Type.String({ description: "gt/lt/gte/lte" }),
        severity: Type.String({ description: "Severity level" }),
        cooldownMs: Type.Number({ description: "Cooldown in ms" }),
      }),
    }),
    execute: async (id, params) =>
      run(() => {
        const p = params as { rule: unknown };
        alerts.addRule(p.rule as never);
        return { added: true };
      }),
  },
  {
    name: "obs_evaluate_alerts",
    label: "Evaluate Alerts",
    description: "Evaluate metric value against all alert rules",
    parameters: Type.Object({
      metric: Type.String({ description: "Metric name" }),
      value: Type.Number({ description: "Current value" }),
    }),
    execute: async (id, params) =>
      run(() => {
        const p = params as { metric: string; value: number };
        return alerts.evaluate(p.metric, p.value);
      }),
  },
  {
    name: "obs_alert_stats",
    label: "Alert Stats",
    description: "Get alert engine statistics",
    parameters: Type.Object({}),
    execute: async (id) =>
      run(() => {
        return alerts.getStats();
      }),
  },
  {
    name: "obs_collect_metrics",
    label: "Collect Metrics",
    description: "Collect metrics for a component",
    parameters: Type.Object({
      component: Type.String({ description: "Component name" }),
      metrics: Type.Object({}, { description: "Metric values (name -> number)" }),
    }),
    execute: async (id, params) =>
      run(() => {
        const p = params as { component: string; metrics: Record<string, number> };
        metrics.collect(p.component, p.metrics);
        return { collected: true };
      }),
  },
  {
    name: "obs_aggregate_metrics",
    label: "Aggregate Metrics",
    description: "Aggregate collected metrics (min/max/avg per metric)",
    parameters: Type.Object({}),
    execute: async (id) =>
      run(() => {
        return metrics.aggregate();
      }),
  },
  {
    name: "obs_export_dashboard",
    label: "Export Dashboard",
    description: "Export the full observability dashboard",
    parameters: Type.Object({}),
    execute: async (id) =>
      run(() => {
        return metrics.exportDashboard();
      }),
  },
];

export default obsTools;
