/** claw-obs v2.0.0 — ObservationCapability Implementation */

import type { AnomalyEvent } from "../obs/models";
import { AgentTracer } from "../obs/tracing/agent_tracer";
import { TokenCounter, CostTracker } from "../obs/metrics/token_counter";
import { KVCacheMonitor } from "../obs/metrics/kv_cache_monitor";
import { LatencyTracker, AnomalyDetector } from "../obs/metrics/latency_tracker";
import { EventBus } from "../obs/core/event_bus";
import { createLogger, type Logger } from "../obs/core/logger";
import type {
  IObservationCapability,
  ObserveContext, ObserveResult,
  MetricsFilter, MetricsResult,
  AnomalyResult,
} from "./types";

export class ObservationCapability implements IObservationCapability {
  readonly name = "observation" as const;
  readonly version = "2.0.0";

  private bus: EventBus;
  private logger: Logger;
  private tracer: AgentTracer;
  private tokenCounter: TokenCounter;
  private costTracker: CostTracker;
  private kvMonitor: KVCacheMonitor;
  private latencyTracker: LatencyTracker;
  private anomalyDetector: AnomalyDetector;
  private disposed = false;

  constructor() {
    try {
      this.logger = createLogger("claw-obs");
      this.bus = new EventBus();
      this.tracer = new AgentTracer();
      this.tokenCounter = new TokenCounter();
      this.costTracker = new CostTracker();
      this.kvMonitor = new KVCacheMonitor();
      this.latencyTracker = new LatencyTracker();
      this.anomalyDetector = new AnomalyDetector();
      this.logger.info("[ObservationCapability] Initialized v2.0.0");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new Error(`ObservationCapability initialization failed: ${msg}`);
    }
  }

  async observe(context?: ObserveContext): Promise<ObserveResult> {
    this.checkDisposed();
    const traceCtx = this.tracer.startTrace();

    if (context) {
      this.tracer.startSpan(
        context.name ?? "observation",
        context.kind ?? "internal",
        context.parentCtx ?? traceCtx,
      );
    }

    return { traceCtx, status: "started" };
  }

  async collectMetrics(filter?: MetricsFilter): Promise<MetricsResult> {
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

  async detectAnomalies(threshold = 2.0): Promise<AnomalyResult> {
    this.checkDisposed();

    const metrics = await this.collectMetrics();
    const events: AnomalyEvent[] = [];

    // Token spike detection
    const avgTokens = metrics.tokens.calls > 0
      ? metrics.tokens.total / metrics.tokens.calls
      : 0;
    const currentTokens = metrics.tokens.total;
    const tokenSpike = this.anomalyDetector.checkTokenSpike(
      currentTokens, avgTokens, threshold,
    );
    if (tokenSpike) events.push(tokenSpike);

    // Latency anomaly detection
    const latencySpike = this.anomalyDetector.checkLatencyAnomaly(
      metrics.latency.p99, metrics.latency.avg, threshold,
    );
    if (latencySpike) events.push(latencySpike);

    return {
      timestamp: Date.now(),
      events,
      pendingCount: this.anomalyDetector.recent().length,
    };
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.tracer = null!;
    this.tokenCounter.reset();
    this.costTracker.reset();
    this.kvMonitor.reset();
    this.latencyTracker.reset();
    this.anomalyDetector.reset();
    this.disposed = true;
    this.logger.info("[ObservationCapability] Disposed");
  }

  private checkDisposed(): void {
    if (this.disposed) {
      throw new Error("ObservationCapability has been disposed");
    }
  }
}
