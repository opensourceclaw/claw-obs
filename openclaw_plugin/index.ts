/**
 * claw-obs v2.3.0 — OpenClaw Plugin Entry Point
 *
 * Standardized OpenClaw Plugin interface for the Observability Platform.
 * Wraps AlertEngine (alerting) and MetricsAggregator (metrics) capabilities.
 */

import { AlertEngine, type AlertRule, type AlertEvent, type AlertStats } from "../src/alerting/engine";
import { MetricsAggregator, type ComponentMetrics, type DashboardData } from "../src/metrics/aggregator";

// ── Plugin Interface Types ──────────────────────────────────────────────

export interface OpenClawPlugin {
  id: string;
  version: string;
  kind: string;
  initialize(config: PluginConfig): Promise<void>;
  shutdown(): Promise<void>;
}

export interface PluginConfig {
  enabled?: boolean;
  metricsHistory?: number;
}

// ── Tool Registration API (subset of the OpenClaw plugin API) ────────────

export interface OpenClawTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (id: string, params: any) => Promise<unknown>;
}

export interface OpenClawPluginApi {
  registerTool(factory: (ctx: any) => OpenClawTool, opts?: { names: string[] }): void;
}

// Re-export capability types for consumers
export type {
  AlertRule,
  AlertEvent,
  AlertStats,
  ComponentMetrics,
  DashboardData,
};

// ── ObsPlugin Implementation ────────────────────────────────────────────

export class ObsPlugin implements OpenClawPlugin {
  readonly id = "claw-obs";
  readonly version = "2.4.1";
  readonly kind = "observability";

  readonly alerting: AlertEngine;
  readonly metrics: MetricsAggregator;

  private initialized = false;

  constructor() {
    this.alerting = new AlertEngine();
    this.metrics = new MetricsAggregator();
  }

  async initialize(config: PluginConfig = {}): Promise<void> {
    if (this.initialized) return;
    if (config.enabled === false) throw new Error("claw-obs plugin disabled by config");
    this.initialized = true;
  }

  async shutdown(): Promise<void> {
    this.alerting.reset();
    this.initialized = false;
  }

  // ── Tool Registration ────────────────────────────────────────────────

  register(api: OpenClawPluginApi): void {
    api.registerTool((_ctx: any) => ({
      name: "obs_add_alert_rule",
      description: "Register an alert rule (metric/threshold/comparison/severity).",
      parameters: {
        type: "object",
        properties: {
          rule: {
            type: "object",
            description: "AlertRule: id, metric, threshold, comparison (gt|lt|gte|lte), severity, cooldownMs",
          },
        },
        required: ["rule"],
      },
      execute: async (_id: string, params: any) => {
        if (!this.initialized) return { error: "ObsPlugin not initialized" };
        try {
          this.addAlertRule(params.rule as AlertRule);
          return { ok: true, ruleId: params.rule.id };
        } catch (error) { return { error: (error as Error).message }; }
      },
    }), { names: ["obs_add_alert_rule"] });

    api.registerTool((_ctx: any) => ({
      name: "obs_evaluate_alerts",
      description: "Evaluate all alert rules against a metric value and return fired alert events.",
      parameters: {
        type: "object",
        properties: {
          metric: { type: "string", description: "Metric name" },
          value: { type: "number", description: "Metric value" },
        },
        required: ["metric", "value"],
      },
      execute: async (_id: string, params: any) => {
        if (!this.initialized) return { error: "ObsPlugin not initialized" };
        try {
          return this.evaluateAlerts(params.metric, params.value);
        } catch (error) { return { error: (error as Error).message }; }
      },
    }), { names: ["obs_evaluate_alerts"] });

    api.registerTool((_ctx: any) => ({
      name: "obs_alert_stats",
      description: "Return alert statistics (total, bySeverity, lastAlertAt).",
      parameters: { type: "object", properties: {} },
      execute: async (_id: string, _params: any) => {
        if (!this.initialized) return { error: "ObsPlugin not initialized" };
        try {
          return this.alertStats();
        } catch (error) { return { error: (error as Error).message }; }
      },
    }), { names: ["obs_alert_stats"] });

    api.registerTool((_ctx: any) => ({
      name: "obs_collect_metrics",
      description: "Record a metrics sample for a component.",
      parameters: {
        type: "object",
        properties: {
          component: { type: "string", description: "Component name" },
          metrics: { type: "object", description: "Metric name -> numeric value" },
        },
        required: ["component", "metrics"],
      },
      execute: async (_id: string, params: any) => {
        if (!this.initialized) return { error: "ObsPlugin not initialized" };
        try {
          this.collectMetrics(params.component, params.metrics as Record<string, number>);
          return { ok: true, component: params.component };
        } catch (error) { return { error: (error as Error).message }; }
      },
    }), { names: ["obs_collect_metrics"] });

    api.registerTool((_ctx: any) => ({
      name: "obs_aggregate_metrics",
      description: "Return min/max/avg aggregates across collected metric samples.",
      parameters: { type: "object", properties: {} },
      execute: async (_id: string, _params: any) => {
        if (!this.initialized) return { error: "ObsPlugin not initialized" };
        try {
          return this.aggregateMetrics();
        } catch (error) { return { error: (error as Error).message }; }
      },
    }), { names: ["obs_aggregate_metrics"] });

    api.registerTool((_ctx: any) => ({
      name: "obs_export_dashboard",
      description: "Export the full metrics dashboard (components, aggregates, trends).",
      parameters: { type: "object", properties: {} },
      execute: async (_id: string, _params: any) => {
        if (!this.initialized) return { error: "ObsPlugin not initialized" };
        try {
          return this.exportDashboard();
        } catch (error) { return { error: (error as Error).message }; }
      },
    }), { names: ["obs_export_dashboard"] });
  }

  // ── Alerting capabilities ────────────────────────────────────────────

  addAlertRule(rule: AlertRule): void {
    this.alerting.addRule(rule);
  }

  evaluateAlerts(metric: string, value: number): AlertEvent[] {
    return this.alerting.evaluate(metric, value);
  }

  alertStats(): AlertStats {
    return this.alerting.getStats();
  }

  // ── Metrics capabilities ─────────────────────────────────────────────

  collectMetrics(component: string, metrics: Record<string, number>): void {
    this.metrics.collect(component, metrics);
  }

  aggregateMetrics(): Record<string, { min: number; max: number; avg: number }> {
    return this.metrics.aggregate();
  }

  exportDashboard(): DashboardData {
    return this.metrics.exportDashboard();
  }
}

export default new ObsPlugin();
