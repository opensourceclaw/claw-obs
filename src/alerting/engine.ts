/** claw-obs v2.2.0 — Alerting & Notification Engine */

export type Severity = "info" | "warning" | "critical";

export interface AlertRule {
  id: string;
  metric: string;
  threshold: number;
  comparison: "gt" | "lt" | "gte" | "lte";
  severity: Severity;
  cooldownMs: number;
}

export interface AlertEvent {
  id: string;
  ruleId: string;
  metric: string;
  value: number;
  threshold: number;
  severity: Severity;
  message: string;
  timestamp: string;
}

export interface AlertStats {
  total: number;
  bySeverity: Record<Severity, number>;
  lastAlertAt: string | null;
}

export class AlertEngine {
  private rules: AlertRule[] = [];
  private history: AlertEvent[] = [];
  private lastFired: Map<string, number> = new Map();
  private counter = 0;

  addRule(rule: AlertRule): void { this.rules.push(rule); }

  evaluate(metric: string, value: number): AlertEvent[] {
    const triggered: AlertEvent[] = [];
    for (const rule of this.rules) {
      if (rule.metric !== metric) continue;
      let breached = false;
      switch (rule.comparison) {
        case "gt": breached = value > rule.threshold; break;
        case "lt": breached = value < rule.threshold; break;
        case "gte": breached = value >= rule.threshold; break;
        case "lte": breached = value <= rule.threshold; break;
      }
      if (!breached) continue;

      // Deduplication: check cooldown
      const lastTime = this.lastFired.get(rule.id) ?? 0;
      if (Date.now() - lastTime < rule.cooldownMs) continue;

      this.lastFired.set(rule.id, Date.now());
      const event: AlertEvent = {
        id: `alert-${++this.counter}`,
        ruleId: rule.id,
        metric, value, threshold: rule.threshold,
        severity: rule.severity,
        message: `${rule.severity.toUpperCase()}: ${metric}=${value} (threshold: ${rule.comparison} ${rule.threshold})`,
        timestamp: new Date().toISOString(),
      };
      this.history.push(event);
      triggered.push(event);
    }
    return triggered;
  }

  getHistory(): AlertEvent[] { return [...this.history]; }
  getStats(): AlertStats {
    const bySeverity: Record<Severity, number> = { info: 0, warning: 0, critical: 0 };
    for (const e of this.history) bySeverity[e.severity]++;
    return { total: this.history.length, bySeverity, lastAlertAt: this.history.length > 0 ? this.history[this.history.length - 1].timestamp : null };
  }
  reset(): void { this.rules = []; this.history = []; this.lastFired.clear(); this.counter = 0; }
}
