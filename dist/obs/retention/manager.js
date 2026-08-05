"use strict";
/**
 * Retention Manager
 * v1.3.0 - TTL cleanup management
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RetentionManager = void 0;
const logger_js_1 = require("../core/logger.js");
/**
 * Default retention policy
 */
const DEFAULT_POLICY = {
    metricRetentionDays: 7,
    alertRetentionDays: 30,
    cleanupIntervalMs: 3600000,
    batchSize: 1000,
};
/**
 * Retention Manager
 * Manages TTL cleanup logic
 */
class RetentionManager {
    logger = (0, logger_js_1.createLogger)("retention-manager");
    policy;
    cleanupTimer;
    metricCleanupCallback;
    alertCleanupCallback;
    stats = {
        lastCleanup: null,
        totalCleanups: 0,
        totalMetricsRemoved: 0,
        totalAlertsRemoved: 0,
        policy: DEFAULT_POLICY,
        autoCleanupRunning: false,
    };
    constructor(policy = {}) {
        this.policy = { ...DEFAULT_POLICY, ...policy };
        this.stats.policy = this.policy;
    }
    // ──────────────────────────────────────────────────────────
    // Callback Registration
    // ──────────────────────────────────────────────────────────
    /**
     * Register metric cleanup callback
     */
    onMetricCleanup(callback) {
        this.metricCleanupCallback = callback;
    }
    /**
     * Register alert cleanup callback
     */
    onAlertCleanup(callback) {
        this.alertCleanupCallback = callback;
    }
    // ──────────────────────────────────────────────────────────
    // Policy Management
    // ──────────────────────────────────────────────────────────
    /**
     * Set retention policy
     */
    setPolicy(policy) {
        this.policy = { ...this.policy, ...policy };
        this.stats.policy = this.policy;
        this.logger.info("Retention policy updated:", this.policy);
        if (this.stats.autoCleanupRunning) {
            this.stopAutoCleanup();
            this.startAutoCleanup();
        }
    }
    /**
     * Get current policy
     */
    getPolicy() {
        return { ...this.policy };
    }
    // ──────────────────────────────────────────────────────────
    // Cleanup Operations
    // ──────────────────────────────────────────────────────────
    /**
     * Trigger manual cleanup
     */
    async cleanup() {
        const startTime = Date.now();
        const result = {
            metricsRemoved: 0,
            alertsRemoved: 0,
            durationMs: 0,
            timestamp: startTime,
        };
        this.logger.info("Starting cleanup...");
        if (this.metricCleanupCallback) {
            const metricCutoff = Date.now() - this.policy.metricRetentionDays * 24 * 60 * 60 * 1000;
            try {
                result.metricsRemoved = await this.metricCleanupCallback(metricCutoff);
                this.stats.totalMetricsRemoved += result.metricsRemoved;
            }
            catch (e) {
                this.logger.error("Metric cleanup failed:", e);
            }
        }
        if (this.alertCleanupCallback) {
            const alertCutoff = Date.now() - this.policy.alertRetentionDays * 24 * 60 * 60 * 1000;
            try {
                result.alertsRemoved = await this.alertCleanupCallback(alertCutoff);
                this.stats.totalAlertsRemoved += result.alertsRemoved;
            }
            catch (e) {
                this.logger.error("Alert cleanup failed:", e);
            }
        }
        result.durationMs = Date.now() - startTime;
        this.stats.lastCleanup = startTime;
        this.stats.totalCleanups++;
        this.logger.info(`Cleanup completed: metrics=${result.metricsRemoved}, alerts=${result.alertsRemoved}, duration=${result.durationMs}ms`);
        return result;
    }
    /**
     * Cleanup metrics only
     */
    async cleanupMetrics() {
        if (!this.metricCleanupCallback) {
            this.logger.warn("No metric cleanup callback registered");
            return 0;
        }
        const cutoff = Date.now() - this.policy.metricRetentionDays * 24 * 60 * 60 * 1000;
        const removed = await this.metricCleanupCallback(cutoff);
        this.stats.totalMetricsRemoved += removed;
        this.logger.info(`Metrics cleanup: removed ${removed} entries`);
        return removed;
    }
    /**
     * Cleanup alerts only
     */
    async cleanupAlerts() {
        if (!this.alertCleanupCallback) {
            this.logger.warn("No alert cleanup callback registered");
            return 0;
        }
        const cutoff = Date.now() - this.policy.alertRetentionDays * 24 * 60 * 60 * 1000;
        const removed = await this.alertCleanupCallback(cutoff);
        this.stats.totalAlertsRemoved += removed;
        this.logger.info(`Alerts cleanup: removed ${removed} entries`);
        return removed;
    }
    // ──────────────────────────────────────────────────────────
    // Auto Cleanup
    // ──────────────────────────────────────────────────────────
    /**
     * Start auto cleanup
     */
    startAutoCleanup() {
        if (this.cleanupTimer) {
            this.logger.warn("Auto cleanup already running");
            return;
        }
        this.cleanupTimer = setInterval(async () => {
            try {
                await this.cleanup();
            }
            catch (e) {
                this.logger.error("Auto cleanup failed:", e);
            }
        }, this.policy.cleanupIntervalMs);
        this.stats.autoCleanupRunning = true;
        this.logger.info(`Auto cleanup started (interval: ${this.policy.cleanupIntervalMs}ms)`);
    }
    /**
     * Stop auto cleanup
     */
    stopAutoCleanup() {
        if (this.cleanupTimer) {
            clearInterval(this.cleanupTimer);
            this.cleanupTimer = undefined;
        }
        this.stats.autoCleanupRunning = false;
        this.logger.info("Auto cleanup stopped");
    }
    /**
     * Check auto cleanup status
     */
    isAutoCleanupRunning() {
        return this.stats.autoCleanupRunning;
    }
    // ──────────────────────────────────────────────────────────
    // Stats
    // ──────────────────────────────────────────────────────────
    /**
     * Get stats
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * Reset stats
     */
    resetStats() {
        this.stats = {
            lastCleanup: null,
            totalCleanups: 0,
            totalMetricsRemoved: 0,
            totalAlertsRemoved: 0,
            policy: this.policy,
            autoCleanupRunning: this.stats.autoCleanupRunning,
        };
        this.logger.info("Retention stats reset");
    }
    /**
     * Close manager
     */
    close() {
        this.stopAutoCleanup();
        this.logger.info("Retention manager closed");
    }
}
exports.RetentionManager = RetentionManager;
