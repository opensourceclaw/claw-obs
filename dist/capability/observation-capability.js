"use strict";
/** claw-obs v2.0.0 — ObservationCapability Implementation */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ObservationCapability = void 0;
const agent_tracer_1 = require("../obs/tracing/agent_tracer");
const token_counter_1 = require("../obs/metrics/token_counter");
const kv_cache_monitor_1 = require("../obs/metrics/kv_cache_monitor");
const latency_tracker_1 = require("../obs/metrics/latency_tracker");
const event_bus_1 = require("../obs/core/event_bus");
const logger_1 = require("../obs/core/logger");
class ObservationCapability {
    name = "observation";
    version = "2.0.0";
    bus;
    logger;
    tracer;
    tokenCounter;
    costTracker;
    kvMonitor;
    latencyTracker;
    anomalyDetector;
    disposed = false;
    constructor() {
        try {
            this.logger = (0, logger_1.createLogger)("claw-obs");
            this.bus = new event_bus_1.EventBus();
            this.tracer = new agent_tracer_1.AgentTracer();
            this.tokenCounter = new token_counter_1.TokenCounter();
            this.costTracker = new token_counter_1.CostTracker();
            this.kvMonitor = new kv_cache_monitor_1.KVCacheMonitor();
            this.latencyTracker = new latency_tracker_1.LatencyTracker();
            this.anomalyDetector = new latency_tracker_1.AnomalyDetector();
            this.logger.info("[ObservationCapability] Initialized v2.0.0");
        }
        catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            throw new Error(`ObservationCapability initialization failed: ${msg}`);
        }
    }
    async observe(context) {
        this.checkDisposed();
        const traceCtx = this.tracer.startTrace();
        if (context) {
            this.tracer.startSpan(context.name ?? "observation", context.kind ?? "internal", context.parentCtx ?? traceCtx);
        }
        return { traceCtx, status: "started" };
    }
    async collectMetrics(filter) {
        this.checkDisposed();
        const tokenTotals = this.tokenCounter.totals;
        const costTotals = this.costTracker.totals;
        const kvSnaps = this.kvMonitor.recent(1);
        const degradation = this.kvMonitor.detectDegradation();
        const layerSummary = this.kvMonitor.layerSummary();
        const latencyStats = this.latencyTracker.stats();
        return {
            timestamp: Date.now(),
            tokens: tokenTotals,
            cost: costTotals,
            kvCache: kvSnaps.length > 0
                ? { hitRate: kvSnaps[0].hitRate, degradation, layerSummary }
                : null,
            latency: latencyStats,
        };
    }
    async detectAnomalies(threshold = 2.0) {
        this.checkDisposed();
        const metrics = await this.collectMetrics();
        const events = [];
        // Token spike detection
        const avgTokens = metrics.tokens.calls > 0
            ? metrics.tokens.total / metrics.tokens.calls
            : 0;
        const currentTokens = metrics.tokens.total;
        const tokenSpike = this.anomalyDetector.checkTokenSpike(currentTokens, avgTokens, threshold);
        if (tokenSpike)
            events.push(tokenSpike);
        // Latency anomaly detection
        const latencySpike = this.anomalyDetector.checkLatencyAnomaly(metrics.latency.p99, metrics.latency.avg, threshold);
        if (latencySpike)
            events.push(latencySpike);
        return {
            timestamp: Date.now(),
            events,
            pendingCount: this.anomalyDetector.recent().length,
        };
    }
    async dispose() {
        if (this.disposed)
            return;
        this.tracer = null;
        this.tokenCounter.reset();
        this.costTracker.reset();
        this.kvMonitor.reset();
        this.latencyTracker.reset();
        this.anomalyDetector.reset();
        this.disposed = true;
        this.logger.info("[ObservationCapability] Disposed");
    }
    checkDisposed() {
        if (this.disposed) {
            throw new Error("ObservationCapability has been disposed");
        }
    }
}
exports.ObservationCapability = ObservationCapability;
