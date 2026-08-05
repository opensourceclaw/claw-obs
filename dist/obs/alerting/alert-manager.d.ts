import type { Alert, AlertRule, AlertStatus, AlertSeverity, AlertStats, MetricsSnapshot } from "./types.js";
import { AlertRuleEngine } from "./rule-engine.js";
/**
 * Alert Manager Configuration
 */
export interface AlertManagerConfig {
    cooldown?: number;
    maxHistory?: number;
}
/**
 * Alert Manager
 * Core class for managing alerts
 */
export declare class AlertManager {
    private engine;
    private alerts;
    private alertHistory;
    private cooldown;
    private maxHistory;
    private lastAlertTime;
    constructor(config?: AlertManagerConfig);
    /**
     * Add an alert rule
     */
    addRule(rule: AlertRule): void;
    /**
     * Remove an alert rule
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
     * Enable a rule
     */
    enableRule(ruleId: string): boolean;
    /**
     * Disable a rule
     */
    disableRule(ruleId: string): boolean;
    /**
     * Check metrics and generate alerts
     */
    check(snapshot: MetricsSnapshot): Alert[];
    /**
     * Create an alert from evaluation result
     */
    private createAlert;
    /**
     * Get active (firing) alerts
     */
    getActiveAlerts(): Alert[];
    /**
     * Get alerts by status
     */
    getAlertsByStatus(status: AlertStatus): Alert[];
    /**
     * Get alerts by severity
     */
    getAlertsBySeverity(severity: AlertSeverity): Alert[];
    /**
     * Resolve an alert
     */
    resolveAlert(alertId: string): boolean;
    /**
     * Get alert by ID
     */
    getAlert(alertId: string): Alert | undefined;
    /**
     * Get alert history
     */
    getHistory(limit?: number): Alert[];
    /**
     * Get alert statistics
     */
    getStats(): AlertStats;
    /**
     * Clear all alerts
     */
    clearAlerts(): void;
    /**
     * Get the rule engine
     */
    getEngine(): AlertRuleEngine;
}
