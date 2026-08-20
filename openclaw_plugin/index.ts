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
  readonly version = "2.3.0";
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
