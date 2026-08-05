/**
 * Alert History Storage
 * v1.3.0 - Memory + File persistence
 */
import type { Alert, AlertHistoryEntry, AlertHistoryFilter, AlertHistoryStats, AlertStatus, HistoryStorageConfig } from "./types.js";
/**
 * Alert History Storage
 * Supports memory and file storage modes
 */
export declare class AlertHistoryStorage {
    private logger;
    private config;
    private memoryStore;
    private pendingWrites;
    private batchTimer?;
    private statsCache;
    constructor(config?: Partial<HistoryStorageConfig>);
    /**
     * Save single alert
     */
    save(alert: Alert): Promise<void>;
    /**
     * Save batch alerts
     */
    saveBatch(alerts: Alert[]): Promise<void>;
    /**
     * Update alert status
     */
    updateStatus(alertId: string, status: AlertStatus, resolvedAt?: number): Promise<boolean>;
    /**
     * Query alert history
     */
    query(filter: AlertHistoryFilter): Promise<AlertHistoryEntry[]>;
    /**
     * Get single alert
     */
    get(alertId: string): Promise<AlertHistoryEntry | null>;
    /**
     * Get statistics
     */
    getStats(): Promise<AlertHistoryStats>;
    /**
     * Persist to file
     */
    persist(): Promise<void>;
    /**
     * Load from file
     */
    load(): Promise<void>;
    /**
     * Cleanup old data
     */
    cleanup(olderThanMs: number): Promise<number>;
    /**
     * Clear all history
     */
    clear(): Promise<void>;
    private addToMemory;
    private startBatchWriter;
    private invalidateStats;
    /**
     * Stop batch writer
     */
    stopBatchWriter(): void;
    /**
     * Close storage
     */
    close(): Promise<void>;
}
