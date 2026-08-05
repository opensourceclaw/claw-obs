/**
 * Retention Manager
 * v1.3.0 - TTL cleanup management
 */
import type { RetentionPolicy, CleanupResult, RetentionStats } from "./types.js";
/**
 * Cleanup callback type
 */
export type CleanupCallback = (olderThanMs: number) => Promise<number>;
/**
 * Retention Manager
 * Manages TTL cleanup logic
 */
export declare class RetentionManager {
    private logger;
    private policy;
    private cleanupTimer?;
    private metricCleanupCallback?;
    private alertCleanupCallback?;
    private stats;
    constructor(policy?: Partial<RetentionPolicy>);
    /**
     * Register metric cleanup callback
     */
    onMetricCleanup(callback: CleanupCallback): void;
    /**
     * Register alert cleanup callback
     */
    onAlertCleanup(callback: CleanupCallback): void;
    /**
     * Set retention policy
     */
    setPolicy(policy: Partial<RetentionPolicy>): void;
    /**
     * Get current policy
     */
    getPolicy(): RetentionPolicy;
    /**
     * Trigger manual cleanup
     */
    cleanup(): Promise<CleanupResult>;
    /**
     * Cleanup metrics only
     */
    cleanupMetrics(): Promise<number>;
    /**
     * Cleanup alerts only
     */
    cleanupAlerts(): Promise<number>;
    /**
     * Start auto cleanup
     */
    startAutoCleanup(): void;
    /**
     * Stop auto cleanup
     */
    stopAutoCleanup(): void;
    /**
     * Check auto cleanup status
     */
    isAutoCleanupRunning(): boolean;
    /**
     * Get stats
     */
    getStats(): RetentionStats;
    /**
     * Reset stats
     */
    resetStats(): void;
    /**
     * Close manager
     */
    close(): void;
}
