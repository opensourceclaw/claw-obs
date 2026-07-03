// claw-obs - Alert Rule Engine
// v1.2.0 - Alert System

import type { 
  AlertRule, 
  AlertCondition, 
  AlertMetric, 
  AlertOperator,
  CompositeCondition,
  RateCondition,
  MetricsSnapshot,
  AlertEvaluation,
  MetricsHistory
} from "./types.js";

/**
 * Compare two values using operator
 */
function compare(value: number, operator: AlertOperator, threshold: number): boolean {
  switch (operator) {
    case "gt":
      return value > threshold;
    case "lt":
      return value < threshold;
    case "eq":
      return value === threshold;
    case "gte":
      return value >= threshold;
    case "lte":
      return value <= threshold;
    default:
      return false;
  }
}

/**
 * Get metric value from snapshot
 */
function getMetricValue(snapshot: MetricsSnapshot, metric: AlertMetric): number | undefined {
  switch (metric) {
    case "latency":
      // Use p99 as default for latency
      return snapshot.metrics.latency?.p99 ?? snapshot.metrics.latency?.p95;
    case "tokens":
      return snapshot.metrics.tokens?.total;
    case "cost":
      return snapshot.metrics.cost;
    case "error_rate":
      return snapshot.metrics.error_rate;
    case "cache_hit_rate":
      return snapshot.metrics.cache_hit_rate;
    case "custom":
      return undefined;
    default:
      return undefined;
  }
}

/**
 * Alert Rule Engine
 * Evaluates alert rules against metrics snapshots
 */
export class AlertRuleEngine {
  private rules: Map<string, AlertRule> = new Map();
  private metricsHistory: Map<string, MetricsHistory[]> = new Map();
  private maxHistorySize = 100;

  /**
   * Add a rule to the engine
   */
  addRule(rule: AlertRule): void {
    this.rules.set(rule.id, rule);
  }

  /**
   * Remove a rule from the engine
   */
  removeRule(ruleId: string): boolean {
    return this.rules.delete(ruleId);
  }

  /**
   * Get a rule by ID
   */
  getRule(ruleId: string): AlertRule | undefined {
    return this.rules.get(ruleId);
  }

  /**
   * Get all rules
   */
  getAllRules(): AlertRule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Get enabled rules
   */
  getEnabledRules(): AlertRule[] {
    return this.getAllRules().filter(rule => rule.enabled);
  }

  /**
   * Enable a rule
   */
  enableRule(ruleId: string): boolean {
    const rule = this.rules.get(ruleId);
    if (rule) {
      rule.enabled = true;
      return true;
    }
    return false;
  }

  /**
   * Disable a rule
   */
  disableRule(ruleId: string): boolean {
    const rule = this.rules.get(ruleId);
    if (rule) {
      rule.enabled = false;
      return true;
    }
    return false;
  }

  /**
   * Evaluate a composite condition
   */
  private evaluateCompositeCondition(
    composite: CompositeCondition,
    snapshot: MetricsSnapshot
  ): { triggered: boolean; matchedConditions: number[] } {
    const results: boolean[] = [];
    
    for (const condition of composite.conditions) {
      const value = getMetricValue(snapshot, condition.metric);
      if (value === undefined) {
        results.push(false);
        continue;
      }
      results.push(compare(value, condition.operator, condition.threshold));
    }

    const matchedIndices = results
      .map((matched, idx) => (matched ? idx : -1))
      .filter(idx => idx >= 0);

    let triggered: boolean;
    if (composite.operator === "AND") {
      const threshold = composite.threshold ?? composite.conditions.length;
      triggered = matchedIndices.length >= threshold;
    } else {
      // OR: any condition matched
      triggered = matchedIndices.length > 0;
    }

    return { triggered, matchedConditions: matchedIndices };
  }

  /**
   * Evaluate a rate-based condition
   */
  private evaluateRateCondition(
    rateCondition: RateCondition,
    snapshot: MetricsSnapshot
  ): { triggered: boolean; changePercent: number } {
    const metricKey = rateCondition.metric;
    const currentValue = getMetricValue(snapshot, metricKey);
    
    if (currentValue === undefined) {
      return { triggered: false, changePercent: 0 };
    }

    // Get historical values
    const history = this.metricsHistory.get(metricKey) || [];
    
    if (history.length === 0) {
      // No history, cannot calculate rate change
      return { triggered: false, changePercent: 0 };
    }

    // Use the oldest value as baseline
    const baselineValue = history[0].value;
    
    if (baselineValue === 0) {
      return { triggered: false, changePercent: 0 };
    }

    const changePercent = ((currentValue - baselineValue) / baselineValue) * 100;
    let triggered: boolean;

    if (rateCondition.changeType === "increase") {
      triggered = changePercent >= rateCondition.thresholdPercent;
    } else {
      triggered = changePercent <= -rateCondition.thresholdPercent;
    }

    // Update history
    this.recordMetric(metricKey, currentValue, snapshot.timestamp);

    return { triggered, changePercent };
  }

  /**
   * Record metric value to history (for rate calculation)
   */
  recordMetric(metric: string, value: number, timestamp: number): void {
    const history = this.metricsHistory.get(metric) || [];
    history.push({ timestamp, value });
    
    // Keep only recent history
    if (history.length > this.maxHistorySize) {
      history.shift();
    }
    
    this.metricsHistory.set(metric, history);
  }

  /**
   * Clear metrics history
   */
  clearHistory(): void {
    this.metricsHistory.clear();
  }

  /**
   * Evaluate a single rule against a metrics snapshot
   */
  evaluateRule(rule: AlertRule, snapshot: MetricsSnapshot): AlertEvaluation {
    // Check for composite condition first
    if (rule.compositeCondition) {
      const result = this.evaluateCompositeCondition(rule.compositeCondition, snapshot);
      return {
        ruleId: rule.id,
        triggered: result.triggered,
        matchedConditions: result.matchedConditions,
        timestamp: snapshot.timestamp,
      };
    }

    // Check for rate-based condition
    if (rule.rateCondition) {
      const result = this.evaluateRateCondition(rule.rateCondition, snapshot);
      return {
        ruleId: rule.id,
        triggered: result.triggered,
        changePercent: result.changePercent,
        timestamp: snapshot.timestamp,
      };
    }

    // Standard condition evaluation
    if (!rule.condition) {
      return {
        ruleId: rule.id,
        triggered: false,
        timestamp: snapshot.timestamp,
      };
    }

    const value = getMetricValue(snapshot, rule.condition.metric);
    
    if (value === undefined) {
      return {
        ruleId: rule.id,
        triggered: false,
        timestamp: snapshot.timestamp,
      };
    }

    // Record for rate calculations
    this.recordMetric(rule.condition.metric, value, snapshot.timestamp);

    const triggered = compare(value, rule.condition.operator, rule.condition.threshold);

    return {
      ruleId: rule.id,
      triggered,
      value,
      timestamp: snapshot.timestamp,
    };
  }

  /**
   * Evaluate all enabled rules against a metrics snapshot
   */
  evaluateAll(snapshot: MetricsSnapshot): AlertEvaluation[] {
    const enabledRules = this.getEnabledRules();
    return enabledRules.map(rule => this.evaluateRule(rule, snapshot));
  }

  /**
   * Get triggered alerts from evaluation results
   */
  getTriggeredAlerts(snapshot: MetricsSnapshot): AlertEvaluation[] {
    return this.evaluateAll(snapshot).filter(e => e.triggered);
  }

  /**
   * Create a rule with default values
   */
  static createRule(
    id: string,
    name: string,
    metric: AlertMetric,
    operator: AlertOperator,
    threshold: number,
    severity: AlertRule["severity"] = "medium"
  ): AlertRule {
    return {
      id,
      name,
      condition: {
        metric,
        operator,
        threshold,
        window: 60000, // default 1 minute
      },
      severity,
      enabled: true,
      cooldown: 300000, // 5 minutes default
    };
  }

  /**
   * Create a composite rule
   */
  static createCompositeRule(
    id: string,
    name: string,
    conditions: AlertCondition[],
    operator: "AND" | "OR",
    threshold?: number,
    severity: AlertRule["severity"] = "medium"
  ): AlertRule {
    return {
      id,
      name,
      compositeCondition: {
        operator,
        conditions,
        threshold,
      },
      severity,
      enabled: true,
      cooldown: 300000,
    };
  }

  /**
   * Create a rate-based rule
   */
  static createRateRule(
    id: string,
    name: string,
    metric: AlertMetric,
    changeType: "increase" | "decrease",
    thresholdPercent: number,
    severity: AlertRule["severity"] = "medium"
  ): AlertRule {
    return {
      id,
      name,
      rateCondition: {
        metric,
        changeType,
        thresholdPercent,
        window: 60000,
      },
      severity,
      enabled: true,
      cooldown: 300000,
    };
  }
}
