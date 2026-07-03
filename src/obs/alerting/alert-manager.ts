// claw-obs - Alert Manager
// v1.2.0 - Alert System

import type { 
  Alert, 
  AlertRule, 
  AlertStatus,
  AlertSeverity,
  AlertStats,
  MetricsSnapshot,
  AlertEvaluation
} from "./types.js";
import { AlertRuleEngine } from "./rule-engine.js";

/**
 * Alert Manager Configuration
 */
export interface AlertManagerConfig {
  cooldown?: number; // default cooldown in ms
  maxHistory?: number; // max alert history size
}

/**
 * Alert Manager
 * Core class for managing alerts
 */
export class AlertManager {
  private engine: AlertRuleEngine;
  private alerts: Map<string, Alert> = new Map();
  private alertHistory: Alert[] = [];
  private cooldown: number;
  private maxHistory: number;
  private lastAlertTime: Map<string, number> = new Map();

  constructor(config: AlertManagerConfig = {}) {
    this.engine = new AlertRuleEngine();
    this.cooldown = config.cooldown ?? 300000; // 5 minutes default
    this.maxHistory = config.maxHistory ?? 1000;
  }

  // ──────────────────────────────────────────────────────────
  // Rule Management
  // ──────────────────────────────────────────────────────────

  /**
   * Add an alert rule
   */
  addRule(rule: AlertRule): void {
    this.engine.addRule(rule);
  }

  /**
   * Remove an alert rule
   */
  removeRule(ruleId: string): boolean {
    return this.engine.removeRule(ruleId);
  }

  /**
   * Get a rule by ID
   */
  getRule(ruleId: string): AlertRule | undefined {
    return this.engine.getRule(ruleId);
  }

  /**
   * Get all rules
   */
  getAllRules(): AlertRule[] {
    return this.engine.getAllRules();
  }

  /**
   * Enable a rule
   */
  enableRule(ruleId: string): boolean {
    return this.engine.enableRule(ruleId);
  }

  /**
   * Disable a rule
   */
  disableRule(ruleId: string): boolean {
    return this.engine.disableRule(ruleId);
  }

  // ──────────────────────────────────────────────────────────
  // Alert Checking
  // ──────────────────────────────────────────────────────────

  /**
   * Check metrics and generate alerts
   */
  check(snapshot: MetricsSnapshot): Alert[] {
    const triggered = this.engine.getTriggeredAlerts(snapshot);
    const newAlerts: Alert[] = [];

    for (const evaluation of triggered) {
      const rule = this.engine.getRule(evaluation.ruleId);
      if (!rule) continue;

      // Check cooldown
      const lastTime = this.lastAlertTime.get(rule.id) ?? 0;
      const now = Date.now();
      if (now - lastTime < rule.cooldown) {
        continue;
      }

      // Create alert
      const alert = this.createAlert(rule, evaluation);
      this.alerts.set(alert.id, alert);
      this.lastAlertTime.set(rule.id, now);
      newAlerts.push(alert);
    }

    return newAlerts;
  }

  /**
   * Create an alert from evaluation result
   */
  private createAlert(rule: AlertRule, evaluation: AlertEvaluation): Alert {
    const alert: Alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ruleId: rule.id,
      ruleName: rule.name,
      status: "firing",
      severity: rule.severity,
      value: evaluation.value ?? 0,
      threshold: evaluation.threshold ?? rule.condition?.threshold ?? 0,
      condition: rule.condition ?? rule.compositeCondition?.conditions[0] ?? rule.rateCondition ? {
        metric: rule.rateCondition?.metric ?? "custom",
        operator: "gt",
        threshold: rule.rateCondition?.thresholdPercent ?? 0,
        window: rule.rateCondition?.window ?? 60000,
      } : {
        metric: "custom",
        operator: "gt",
        threshold: 0,
        window: 60000,
      },
      startedAt: evaluation.timestamp,
      labels: rule.tags,
    };

    // Add to history
    this.alertHistory.push(alert);
    if (this.alertHistory.length > this.maxHistory) {
      this.alertHistory.shift();
    }

    return alert;
  }

  // ──────────────────────────────────────────────────────────
  // Alert Management
  // ──────────────────────────────────────────────────────────

  /**
   * Get active (firing) alerts
   */
  getActiveAlerts(): Alert[] {
    return Array.from(this.alerts.values()).filter(a => a.status === "firing");
  }

  /**
   * Get alerts by status
   */
  getAlertsByStatus(status: AlertStatus): Alert[] {
    return Array.from(this.alerts.values()).filter(a => a.status === status);
  }

  /**
   * Get alerts by severity
   */
  getAlertsBySeverity(severity: AlertSeverity): Alert[] {
    return Array.from(this.alerts.values()).filter(a => a.severity === severity);
  }

  /**
   * Resolve an alert
   */
  resolveAlert(alertId: string): boolean {
    const alert = this.alerts.get(alertId);
    if (alert && alert.status === "firing") {
      alert.status = "resolved";
      alert.resolvedAt = Date.now();
      return true;
    }
    return false;
  }

  /**
   * Get alert by ID
   */
  getAlert(alertId: string): Alert | undefined {
    return this.alerts.get(alertId);
  }

  // ──────────────────────────────────────────────────────────
  // History & Stats
  // ──────────────────────────────────────────────────────────

  /**
   * Get alert history
   */
  getHistory(limit?: number): Alert[] {
    if (limit) {
      return this.alertHistory.slice(-limit);
    }
    return [...this.alertHistory];
  }

  /**
   * Get alert statistics
   */
  getStats(): AlertStats {
    const alerts = Array.from(this.alerts.values());
    
    const bySeverity: Record<AlertSeverity, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };

    for (const alert of alerts) {
      bySeverity[alert.severity]++;
    }

    return {
      totalAlerts: alerts.length,
      firing: alerts.filter(a => a.status === "firing").length,
      resolved: alerts.filter(a => a.status === "resolved").length,
      bySeverity,
    };
  }

  /**
   * Clear all alerts
   */
  clearAlerts(): void {
    this.alerts.clear();
    this.alertHistory = [];
    this.lastAlertTime.clear();
  }

  // ──────────────────────────────────────────────────────────
  // Engine Access
  // ──────────────────────────────────────────────────────────

  /**
   * Get the rule engine
   */
  getEngine(): AlertRuleEngine {
    return this.engine;
  }
}
