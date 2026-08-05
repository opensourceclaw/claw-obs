"use strict";
/**
 * Alert Suppression
 * v1.3.0 - Alert silencing and suppression rules
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertSuppression = void 0;
const logger_js_1 = require("../core/logger.js");
/**
 * Alert Suppression Manager
 * Manages suppression rules and alert silencing
 */
class AlertSuppression {
    logger = (0, logger_js_1.createLogger)("alert-suppression");
    suppressions = new Map();
    options;
    constructor(options = {}) {
        this.options = {
            defaultDuration: options.defaultDuration ?? 3600000, // 1 hour
            maxSuppressions: options.maxSuppressions ?? 1000,
        };
    }
    // ──────────────────────────────────────────────────────────
    // Suppression Management
    // ──────────────────────────────────────────────────────────
    /**
     * Add suppression rule
     */
    addSuppression(ruleId, duration, reason) {
        const id = this.generateId();
        const suppressionDuration = duration ?? this.options.defaultDuration;
        const rule = {
            id,
            ruleId,
            startTime: Date.now(),
            duration: suppressionDuration,
            reason,
            enabled: true,
        };
        this.suppressions.set(id, rule);
        this.logger.info(`Suppression added: ruleId=${ruleId}, duration=${suppressionDuration}ms, reason=${reason ?? "none"}`);
        this.enforceMaxSuppressions();
        return rule;
    }
    /**
     * Remove suppression by ID
     */
    removeSuppression(id) {
        const rule = this.suppressions.get(id);
        if (!rule) {
            return false;
        }
        this.suppressions.delete(id);
        this.logger.info(`Suppression removed: id=${id}, ruleId=${rule.ruleId}`);
        return true;
    }
    /**
     * Enable suppression
     */
    enableSuppression(id) {
        const rule = this.suppressions.get(id);
        if (!rule) {
            return false;
        }
        rule.enabled = true;
        this.logger.info(`Suppression enabled: id=${id}`);
        return true;
    }
    /**
     * Disable suppression
     */
    disableSuppression(id) {
        const rule = this.suppressions.get(id);
        if (!rule) {
            return false;
        }
        rule.enabled = false;
        this.logger.info(`Suppression disabled: id=${id}`);
        return true;
    }
    /**
     * Get suppression by ID
     */
    getSuppression(id) {
        return this.suppressions.get(id);
    }
    /**
     * Get all suppressions
     */
    getAllSuppressions() {
        return Array.from(this.suppressions.values());
    }
    /**
     * Get suppressions for a rule ID
     */
    getSuppressionsForRule(ruleId) {
        return this.getAllSuppressions().filter((s) => s.ruleId === ruleId && s.enabled && !this.isExpired(s));
    }
    // ──────────────────────────────────────────────────────────
    // Suppression Check
    // ──────────────────────────────────────────────────────────
    /**
     * Check if an alert should be suppressed
     */
    checkSuppression(ruleId) {
        const activeSuppressions = this.getSuppressionsForRule(ruleId);
        if (activeSuppressions.length === 0) {
            return { suppressed: false };
        }
        // Return the first active suppression
        const rule = activeSuppressions[0];
        const remainingMs = Math.max(0, rule.startTime + rule.duration - Date.now());
        return {
            suppressed: true,
            rule,
            remainingMs,
        };
    }
    /**
     * Check if alert is suppressed
     */
    isSuppressed(ruleId) {
        return this.checkSuppression(ruleId).suppressed;
    }
    // ──────────────────────────────────────────────────────────
    // Cleanup
    // ──────────────────────────────────────────────────────────
    /**
     * Remove expired suppressions
     */
    cleanupExpired() {
        let removed = 0;
        for (const [id, rule] of this.suppressions) {
            if (this.isExpired(rule)) {
                this.suppressions.delete(id);
                removed++;
            }
        }
        if (removed > 0) {
            this.logger.info(`Cleaned up ${removed} expired suppressions`);
        }
        return removed;
    }
    /**
     * Clear all suppressions
     */
    clearAll() {
        this.suppressions.clear();
        this.logger.info("All suppressions cleared");
    }
    // ──────────────────────────────────────────────────────────
    // Stats
    // ──────────────────────────────────────────────────────────
    /**
     * Get suppression count
     */
    getSuppressionCount() {
        return this.suppressions.size;
    }
    /**
     * Get active suppression count
     */
    getActiveSuppressionCount() {
        return this.getAllSuppressions().filter((s) => s.enabled && !this.isExpired(s)).length;
    }
    /**
     * Get suppression stats
     */
    getStats() {
        const all = this.getAllSuppressions();
        const now = Date.now();
        return {
            total: all.length,
            active: all.filter((s) => s.enabled && !this.isExpired(s)).length,
            expired: all.filter((s) => this.isExpired(s)).length,
            disabled: all.filter((s) => !s.enabled).length,
        };
    }
    // ──────────────────────────────────────────────────────────
    // Internal Methods
    // ──────────────────────────────────────────────────────────
    generateId() {
        return `sup_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
    isExpired(rule) {
        return Date.now() > rule.startTime + rule.duration;
    }
    enforceMaxSuppressions() {
        if (this.suppressions.size <= this.options.maxSuppressions) {
            return;
        }
        // Remove oldest expired suppressions first
        const sorted = this.getAllSuppressions().sort((a, b) => a.startTime - b.startTime);
        let toRemove = this.suppressions.size - this.options.maxSuppressions;
        for (const rule of sorted) {
            if (toRemove <= 0)
                break;
            if (this.isExpired(rule)) {
                this.suppressions.delete(rule.id);
                toRemove--;
            }
        }
        // If still over limit, remove oldest regardless of expiry
        if (toRemove > 0) {
            const remaining = this.getAllSuppressions().sort((a, b) => a.startTime - b.startTime);
            for (const rule of remaining) {
                if (toRemove <= 0)
                    break;
                this.suppressions.delete(rule.id);
                toRemove--;
            }
        }
    }
}
exports.AlertSuppression = AlertSuppression;
