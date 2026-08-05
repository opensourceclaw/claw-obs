/** claw-obs v2.0.0 — Capability Layer Types */
import type { TraceContext, AnomalyEvent } from "../obs/models";
export interface ObserveContext {
    name?: string;
    kind?: "agent" | "tool" | "llm" | "internal";
    parentCtx?: TraceContext;
}
export interface ObserveResult {
    traceCtx: TraceContext;
    status: "started" | "active";
}
export interface MetricsFilter {
    names?: string[];
    timeRange?: {
        start: number;
        end: number;
    };
}
export interface MetricsResult {
    timestamp: number;
    tokens: {
        prompt: number;
        completion: number;
        total: number;
        calls: number;
    };
    cost: {
        total: number;
        byModel: Record<string, number>;
    };
    kvCache: {
        hitRate: number;
        degradation: boolean;
        layerSummary: ReturnType<KVCacheMonitor["layerSummary"]>;
    } | null;
    latency: ReturnType<LatencyTracker["stats"]>;
}
export interface AnomalyResult {
    timestamp: number;
    events: AnomalyEvent[];
    pendingCount: number;
}
import type { LatencyTracker } from "../obs/metrics/latency_tracker";
import type { KVCacheMonitor } from "../obs/metrics/kv_cache_monitor";
export interface IObservationCapability {
    readonly name: "observation";
    readonly version: string;
    observe(context?: ObserveContext): Promise<ObserveResult>;
    collectMetrics(filter?: MetricsFilter): Promise<MetricsResult>;
    detectAnomalies(threshold?: number): Promise<AnomalyResult>;
    dispose(): Promise<void>;
}
