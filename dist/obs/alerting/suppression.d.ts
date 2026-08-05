/**
 * Alert Suppression
 * v1.3.0 - Alert silencing and suppression rules
 */
/**
 * Suppression rule
 */
export interface SuppressionRule {
    /** Unique identifier */
    id: string;
    /** Rule ID to suppress */
    ruleId: string;
    /** Suppression start time */
    startTime: number;
    /** Suppression duration (ms) */
    duration: number;
    /** Reason for suppression */
    reason?: string;
    /** Whether suppression is enabled */
    enabled: boolean;
}
/**
 * Suppression options
 */
export interface SuppressionOptions {
    /** Default suppression duration (ms) */
    defaultDuration?: number;
    /** Max suppressions to track */
    maxSuppressions?: number;
}
/**
 * Suppression check result
 */
export interface SuppressionResult {
    /** Whether alert is suppressed */
    suppressed: boolean;
    /** Matching suppression rule (if any) */
    rule?: SuppressionRule;
    /** Remaining duration (ms) */
    remainingMs?: number;
}
/**
 * Alert Suppression Manager
 * Manages suppression rules and alert silencing
 */
export declare class AlertSuppression {
    private logger;
    private suppressions;
    private options;
    constructor(options?: SuppressionOptions);
    /**
     * Add suppression rule
     */
    addSuppression(ruleId: string, duration?: number, reason?: string): SuppressionRule;
    /**
     * Remove suppression by ID
     */
    removeSuppression(id: string): boolean;
    /**
     * Enable suppression
     */
    enableSuppression(id: string): boolean;
    /**
     * Disable suppression
     */
    disableSuppression(id: string): boolean;
    /**
     * Get suppression by ID
     */
    getSuppression(id: string): SuppressionRule | undefined;
    /**
     * Get all suppressions
     */
    getAllSuppressions(): SuppressionRule[];
    /**
     * Get suppressions for a rule ID
     */
    getSuppressionsForRule(ruleId: string): SuppressionRule[];
    /**
     * Check if an alert should be suppressed
     */
    checkSuppression(ruleId: string): SuppressionResult;
    /**
     * Check if alert is suppressed
     */
    isSuppressed(ruleId: string): boolean;
    /**
     * Remove expired suppressions
     */
    cleanupExpired(): number;
    /**
     * Clear all suppressions
     */
    clearAll(): void;
    /**
     * Get suppression count
     */
    getSuppressionCount(): number;
    /**
     * Get active suppression count
     */
    getActiveSuppressionCount(): number;
    /**
     * Get suppression stats
     */
    getStats(): {
        total: number;
        active: number;
        expired: number;
        disabled: number;
    };
    private generateId;
    private isExpired;
    private enforceMaxSuppressions;
}
