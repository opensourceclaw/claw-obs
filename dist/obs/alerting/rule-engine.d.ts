import type { AlertRule, AlertCondition, AlertMetric, AlertOperator, MetricsSnapshot, AlertEvaluation } from "./types.js";
/**
 * Alert Rule Engine
 * Evaluates alert rules against metrics snapshots
 */
export declare class AlertRuleEngine {
    private rules;
    private metricsHistory;
    private maxHistorySize;
    /**
     * Add a rule to the engine
     */
    addRule(rule: AlertRule): void;
    /**
     * Remove a rule from the engine
     */
    removeRule(ruleId: string): boolean;
    /**
     * Get a rule by ID
     */
    getRule(ruleId: string): AlertRule | undefined;
    /**
     * Get all rules
     */
    getAllRules(): AlertRule[];
    /**
     * Get enabled rules
     */
    getEnabledRules(): AlertRule[];
    /**
     * Enable a rule
     */
    enableRule(ruleId: string): boolean;
    /**
     * Disable a rule
     */
    disableRule(ruleId: string): boolean;
    /**
     * Evaluate a composite condition
     */
    private evaluateCompositeCondition;
    /**
     * Evaluate a rate-based condition
     */
    private evaluateRateCondition;
    /**
     * Record metric value to history (for rate calculation)
     */
    recordMetric(metric: string, value: number, timestamp: number): void;
    /**
     * Clear metrics history
     */
    clearHistory(): void;
    /**
     * Evaluate a single rule against a metrics snapshot
     */
    evaluateRule(rule: AlertRule, snapshot: MetricsSnapshot): AlertEvaluation;
    /**
     * Evaluate all enabled rules against a metrics snapshot
     */
    evaluateAll(snapshot: MetricsSnapshot): AlertEvaluation[];
    /**
     * Get triggered alerts from evaluation results
     */
    getTriggeredAlerts(snapshot: MetricsSnapshot): AlertEvaluation[];
    /**
     * Create a rule with default values
     */
    static createRule(id: string, name: string, metric: AlertMetric, operator: AlertOperator, threshold: number, severity?: AlertRule["severity"]): AlertRule;
    /**
     * Create a composite rule
     */
    static createCompositeRule(id: string, name: string, conditions: AlertCondition[], operator: "AND" | "OR", threshold?: number, severity?: AlertRule["severity"]): AlertRule;
    /**
     * Create a rate-based rule
     */
    static createRateRule(id: string, name: string, metric: AlertMetric, changeType: "increase" | "decrease", thresholdPercent: number, severity?: AlertRule["severity"]): AlertRule;
}
