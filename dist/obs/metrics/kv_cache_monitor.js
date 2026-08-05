"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KVCacheMonitor = void 0;
class KVCacheMonitor {
    history = [];
    maxHistory = 1000;
    /** Record a KV-cache snapshot */
    snapshot(params) {
        const missTokens = params.totalTokens - params.cacheTokens;
        const hitRate = params.totalTokens > 0
            ? params.cacheTokens / params.totalTokens
            : 0;
        const snap = {
            timestamp: Date.now(),
            totalTokens: params.totalTokens,
            cacheTokens: params.cacheTokens,
            missTokens,
            hitRate: Math.round(hitRate * 10000) / 10000,
            layerUtilization: params.layerUtilization,
        };
        this.history.push(snap);
        if (this.history.length > this.maxHistory) {
            this.history = this.history.slice(-this.maxHistory);
        }
        return snap;
    }
    /** Get recent snapshots */
    recent(count = 10) {
        return this.history.slice(-count);
    }
    /** Average hit rate over recent window */
    averageHitRate(windowMs = 300000) {
        const cutoff = Date.now() - windowMs;
        const recent = this.history.filter((s) => s.timestamp >= cutoff);
        if (recent.length === 0)
            return 0;
        const sum = recent.reduce((s, r) => s + r.hitRate, 0);
        return Math.round((sum / recent.length) * 10000) / 10000;
    }
    /** Detect cache performance degradation */
    detectDegradation(threshold = 0.2) {
        if (this.history.length < 10)
            return false;
        const recent = this.history.slice(-5);
        const older = this.history.slice(-10, -5);
        const recentAvg = recent.reduce((s, r) => s + r.hitRate, 0) / recent.length;
        const olderAvg = older.reduce((s, r) => s + r.hitRate, 0) / older.length;
        return olderAvg - recentAvg > threshold;
    }
    /** Get layer utilization summary */
    layerSummary() {
        if (this.history.length === 0)
            return null;
        const last = this.history[this.history.length - 1];
        const util = last.layerUtilization;
        return {
            avgUtilization: util.length > 0
                ? Math.round((util.reduce((s, v) => s + v, 0) / util.length) * 10000) / 10000
                : 0,
            maxLayer: Math.max(...util, 0),
            minLayer: Math.min(...util, 1),
        };
    }
    /** Reset history */
    reset() {
        this.history = [];
    }
    get length() {
        return this.history.length;
    }
}
exports.KVCacheMonitor = KVCacheMonitor;
