/** claw-obs v1.0.0 — KV-Cache Monitor ⭐ Core Feature */
import type { KVSnapshot } from "../models";
export declare class KVCacheMonitor {
    private history;
    private maxHistory;
    /** Record a KV-cache snapshot */
    snapshot(params: {
        totalTokens: number;
        cacheTokens: number;
        layerUtilization: number[];
    }): KVSnapshot;
    /** Get recent snapshots */
    recent(count?: number): KVSnapshot[];
    /** Average hit rate over recent window */
    averageHitRate(windowMs?: number): number;
    /** Detect cache performance degradation */
    detectDegradation(threshold?: number): boolean;
    /** Get layer utilization summary */
    layerSummary(): {
        avgUtilization: number;
        maxLayer: number;
        minLayer: number;
    } | null;
    /** Reset history */
    reset(): void;
    get length(): number;
}
