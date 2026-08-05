/**
 * Retention Types
 * v1.3.0
 */
/**
 * Retention policy
 */
export interface RetentionPolicy {
    /** Metric retention days */
    metricRetentionDays: number;
    /** Alert retention days */
    alertRetentionDays: number;
    /** Cleanup interval (ms) */
    cleanupIntervalMs: number;
    /** Batch cleanup size */
    batchSize?: number;
}
/**
 * Cleanup result
 */
export interface CleanupResult {
    /** Metrics removed */
    metricsRemoved: number;
    /** Alerts removed */
    alertsRemoved: number;
    /** Duration (ms) */
    durationMs: number;
    /** Timestamp */
    timestamp: number;
}
/**
 * Retention stats
 */
export interface RetentionStats {
    /** Last cleanup time */
    lastCleanup: number | null;
    /** Total cleanups */
    totalCleanups: number;
    /** Total metrics removed */
    totalMetricsRemoved: number;
    /** Total alerts removed */
    totalAlertsRemoved: number;
    /** Current policy */
    policy: RetentionPolicy;
    /** Auto cleanup status */
    autoCleanupRunning: boolean;
}
