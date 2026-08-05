"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnomalyDetector = exports.LatencyTracker = void 0;
/** claw-obs v1.0.0 — Latency Tracker */
class LatencyTracker {
    samples = [];
    maxSamples = 1000;
    record(ms) {
        this.samples.push(ms);
        if (this.samples.length > this.maxSamples) {
            this.samples = this.samples.slice(-this.maxSamples);
        }
    }
    stats() {
        if (this.samples.length === 0) {
            return { count: 0, avg: 0, p50: 0, p95: 0, p99: 0, min: 0, max: 0 };
        }
        const sorted = [...this.samples].sort((a, b) => a - b);
        const p = (pct) => sorted[Math.floor(sorted.length * pct)] ?? sorted[sorted.length - 1];
        return {
            count: sorted.length,
            avg: Math.round(sorted.reduce((s, v) => s + v, 0) / sorted.length * 100) / 100,
            p50: p(0.5),
            p95: p(0.95),
            p99: p(0.99),
            min: sorted[0],
            max: sorted[sorted.length - 1],
        };
    }
    reset() { this.samples = []; }
}
exports.LatencyTracker = LatencyTracker;
class AnomalyDetector {
    events = [];
    maxEvents = 500;
    /** Detect token usage spike */
    checkTokenSpike(currentTokens, avgTokens, threshold = 2.0) {
        if (avgTokens <= 0)
            return null;
        const ratio = currentTokens / avgTokens;
        if (ratio > threshold) {
            return this.record({
                type: "token_spike",
                severity: ratio > 5 ? "critical" : ratio > 3 ? "high" : "medium",
                description: `Token usage ${ratio.toFixed(1)}x above average`,
                metrics: { currentTokens, avgTokens, ratio },
            });
        }
        return null;
    }
    /** Detect latency anomaly */
    checkLatencyAnomaly(currentMs, avgMs, threshold = 3.0) {
        if (avgMs <= 0)
            return null;
        const ratio = currentMs / avgMs;
        if (ratio > threshold) {
            return this.record({
                type: "latency_spike",
                severity: ratio > 10 ? "critical" : "high",
                description: `Latency ${ratio.toFixed(1)}x above average (${currentMs}ms vs ${avgMs.toFixed(0)}ms)`,
                metrics: { currentMs, avgMs, ratio },
            });
        }
        return null;
    }
    record(event) {
        const full = { ...event, timestamp: Date.now() };
        this.events.push(full);
        if (this.events.length > this.maxEvents) {
            this.events = this.events.slice(-this.maxEvents);
        }
        return full;
    }
    recent(count = 10) {
        return this.events.slice(-count);
    }
    get criticalCount() {
        return this.events.filter((e) => e.severity === "critical").length;
    }
    reset() { this.events = []; }
}
exports.AnomalyDetector = AnomalyDetector;
