/** claw-obs v1.0.0 — Latency Tracker */
export declare class LatencyTracker {
    private samples;
    private maxSamples;
    record(ms: number): void;
    stats(): {
        count: number;
        avg: number;
        p50: number;
        p95: number;
        p99: number;
        min: number;
        max: number;
    };
    reset(): void;
}
/** claw-obs v1.0.0 — Anomaly Detector */
import type { AnomalyEvent } from "../models";
export declare class AnomalyDetector {
    private events;
    private maxEvents;
    /** Detect token usage spike */
    checkTokenSpike(currentTokens: number, avgTokens: number, threshold?: number): AnomalyEvent | null;
    /** Detect latency anomaly */
    checkLatencyAnomaly(currentMs: number, avgMs: number, threshold?: number): AnomalyEvent | null;
    private record;
    recent(count?: number): AnomalyEvent[];
    get criticalCount(): number;
    reset(): void;
}
