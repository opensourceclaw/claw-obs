/** claw-obs v2.2.0 — Alerting & Notification Engine
 *
 * v2.5.0 (T3, design §4) — additive composite-alerting extension. The legacy
 * surface (AlertRule / addRule / evaluate / getHistory / getStats / reset) is
 * behavior-frozen: existing callers keep byte-identical semantics (pi_plugin
 * :50/:65 + 24 legacy tests are the regression lock). Internally every rule
 * is normalized to `{ conditions, combinator }` — an AlertRule IS a
 * single-condition AND rule (special-case unification, design ruling #3), so
 * cooldown / lastFired / history / stats stay one shared mechanism.
 */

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

// ── v2.5.0 composite surface (additive) ──────────────────────────────────

export interface AlertCondition {
  metric: string;
  op: "gt" | "lt" | "gte" | "lte";
  threshold: number;
}

export interface ComposableAlertRule {
  id: string;
  conditions: AlertCondition[];
  combinator: "AND" | "OR";
  severity: Severity;
  cooldownMs: number;
}

/** AlertEvent superset: a composite firing carries the full metric snapshot.
 *  metric = `composite:<ruleId>`; value/threshold mirror the FIRST condition
 *  (field compatibility), the complete readings live in `readings`. */
export interface CompositeAlertEvent extends AlertEvent {
  readings: Record<string, number>;
}

/** Internal unified representation. */
interface NormalizedRule {
  id: string;
  conditions: AlertCondition[];
  combinator: "AND" | "OR";
  severity: Severity;
  cooldownMs: number;
  composite: boolean;
}

function compare(value: number, op: AlertCondition["op"], threshold: number): boolean {
  switch (op) {
    case "gt": return value > threshold;
    case "lt": return value < threshold;
    case "gte": return value >= threshold;
    case "lte": return value <= threshold;
  }
}

function finiteOrNull(v: number | undefined): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

export class AlertEngine {
  private rules: NormalizedRule[] = [];
  private history: AlertEvent[] = [];
  private lastFired: Map<string, number> = new Map();
  private counter = 0;

  /** Legacy surface (frozen): an AlertRule is stored as a single-condition AND rule. */
  addRule(rule: AlertRule): void {
    this.rules.push({
      id: rule.id,
      conditions: [{ metric: rule.metric, op: rule.comparison, threshold: rule.threshold }],
      combinator: "AND",
      severity: rule.severity,
      cooldownMs: rule.cooldownMs,
      composite: false,
    });
  }

  /** v2.5.0: register a multi-condition (AND/OR) rule. */
  addComposableRule(rule: ComposableAlertRule): void {
    this.rules.push({ ...rule, conditions: [...rule.conditions], composite: true });
  }

  /** v2.5.0: idempotent-registration helper (read-only). */
  hasRule(id: string): boolean {
    return this.rules.some((r) => r.id === id);
  }

  /** Legacy surface (frozen): single-metric point evaluation. */
  evaluate(metric: string, value: number): AlertEvent[] {
    const triggered: AlertEvent[] = [];
    for (const rule of this.rules) {
      if (rule.conditions.length !== 1 || rule.conditions[0].metric !== metric) continue;
      const cond = rule.conditions[0];
      if (!compare(value, cond.op, cond.threshold)) continue;

      // Deduplication: check cooldown
      const lastTime = this.lastFired.get(rule.id) ?? 0;
      if (Date.now() - lastTime < rule.cooldownMs) continue;

      this.lastFired.set(rule.id, Date.now());
      const event: AlertEvent = {
        id: `alert-${++this.counter}`,
        ruleId: rule.id,
        metric, value, threshold: cond.threshold,
        severity: rule.severity,
        message: `${rule.severity.toUpperCase()}: ${metric}=${value} (threshold: ${cond.op} ${cond.threshold})`,
        timestamp: new Date().toISOString(),
      };
      this.history.push(event);
      triggered.push(event);
    }
    return triggered;
  }

  /**
   * v2.5.0: evaluate all rules against a multi-metric reading snapshot.
   * Missing / non-finite readings make that condition FALSE (never guessed —
   * an insufficientData window stays silent by design). AND short-circuits on
   * the first false; OR on the first true. Composite events carry the full
   * `readings` snapshot and a message listing every condition verdict.
   */
  evaluateBehavior(readings: Record<string, number>, opts?: { now?: number; substage?: string }): CompositeAlertEvent[] {
    const now = opts?.now ?? Date.now();
    const triggered: CompositeAlertEvent[] = [];
    for (const rule of this.rules) {
      const verdicts = rule.conditions.map((c) => {
        const v = finiteOrNull(readings[c.metric]);
        return v !== undefined && compare(v, c.op, c.threshold);
      });
      const breached = rule.combinator === "AND" ? verdicts.every(Boolean) : verdicts.some(Boolean);
      if (!breached) continue;

      const lastTime = this.lastFired.get(rule.id) ?? 0;
      if (now - lastTime < rule.cooldownMs) continue;
      this.lastFired.set(rule.id, now);

      const first = rule.conditions[0];
      const firstValue = finiteOrNull(readings[first.metric]) ?? NaN;
      const conditionText = rule.conditions
        .map((c) => {
          const v = finiteOrNull(readings[c.metric]);
          return `${c.metric}=${v === undefined ? "<absent>" : v}${c.op}${c.threshold}→${v !== undefined && compare(v, c.op, c.threshold)}`;
        })
        .join(` ${rule.combinator} `);
      const event: CompositeAlertEvent = {
        id: `alert-${++this.counter}`,
        ruleId: rule.id,
        metric: `composite:${rule.id}`,
        value: firstValue,
        threshold: first.threshold,
        severity: rule.severity,
        message: `${rule.severity.toUpperCase()} [${rule.combinator}]: ${conditionText}${opts?.substage ? ` (substage: ${opts.substage})` : ""}`,
        timestamp: new Date(now).toISOString(),
        readings: { ...readings },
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
