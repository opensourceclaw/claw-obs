"use strict";
// claw-obs - Alert Rule Engine
// v1.2.0 - Alert System
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertRuleEngine = void 0;
/**
 * Compare two values using operator
 */
function compare(value, operator, threshold) {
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
function getMetricValue(snapshot, metric) {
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
class AlertRuleEngine {
    rules = new Map();
    metricsHistory = new Map();
    maxHistorySize = 100;
    /**
     * Add a rule to the engine
     */
    addRule(rule) {
        this.rules.set(rule.id, rule);
    }
    /**
     * Remove a rule from the engine
     */
    removeRule(ruleId) {
        return this.rules.delete(ruleId);
    }
    /**
     * Get a rule by ID
     */
    getRule(ruleId) {
        return this.rules.get(ruleId);
    }
    /**
     * Get all rules
     */
    getAllRules() {
        return Array.from(this.rules.values());
    }
    /**
     * Get enabled rules
     */
    getEnabledRules() {
        return this.getAllRules().filter(rule => rule.enabled);
    }
    /**
     * Enable a rule
     */
    enableRule(ruleId) {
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
    disableRule(ruleId) {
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
    evaluateCompositeCondition(composite, snapshot) {
        const results = [];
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
        let triggered;
        if (composite.operator === "AND") {
            const threshold = composite.threshold ?? composite.conditions.length;
            triggered = matchedIndices.length >= threshold;
        }
        else {
            // OR: any condition matched
            triggered = matchedIndices.length > 0;
        }
        return { triggered, matchedConditions: matchedIndices };
    }
    /**
     * Evaluate a rate-based condition
     */
    evaluateRateCondition(rateCondition, snapshot) {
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
        let triggered;
        if (rateCondition.changeType === "increase") {
            triggered = changePercent >= rateCondition.thresholdPercent;
        }
        else {
            triggered = changePercent <= -rateCondition.thresholdPercent;
        }
        // Update history
        this.recordMetric(metricKey, currentValue, snapshot.timestamp);
        return { triggered, changePercent };
    }
    /**
     * Record metric value to history (for rate calculation)
     */
    recordMetric(metric, value, timestamp) {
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
    clearHistory() {
        this.metricsHistory.clear();
    }
    /**
     * Evaluate a single rule against a metrics snapshot
     */
    evaluateRule(rule, snapshot) {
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
    evaluateAll(snapshot) {
        const enabledRules = this.getEnabledRules();
        return enabledRules.map(rule => this.evaluateRule(rule, snapshot));
    }
    /**
     * Get triggered alerts from evaluation results
     */
    getTriggeredAlerts(snapshot) {
        return this.evaluateAll(snapshot).filter(e => e.triggered);
    }
    /**
     * Create a rule with default values
     */
    static createRule(id, name, metric, operator, threshold, severity = "medium") {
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
    static createCompositeRule(id, name, conditions, operator, threshold, severity = "medium") {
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
    static createRateRule(id, name, metric, changeType, thresholdPercent, severity = "medium") {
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
exports.AlertRuleEngine = AlertRuleEngine;
