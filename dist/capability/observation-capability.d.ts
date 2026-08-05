/** claw-obs v2.0.0 — ObservationCapability Implementation */
import type { IObservationCapability, ObserveContext, ObserveResult, MetricsFilter, MetricsResult, AnomalyResult } from "./types";
export declare class ObservationCapability implements IObservationCapability {
    readonly name: "observation";
    readonly version = "2.0.0";
    private bus;
    private logger;
    private tracer;
    private tokenCounter;
    private costTracker;
    private kvMonitor;
    private latencyTracker;
    private anomalyDetector;
    private disposed;
    constructor();
    observe(context?: ObserveContext): Promise<ObserveResult>;
    collectMetrics(filter?: MetricsFilter): Promise<MetricsResult>;
    detectAnomalies(threshold?: number): Promise<AnomalyResult>;
    dispose(): Promise<void>;
    private checkDisposed;
}
