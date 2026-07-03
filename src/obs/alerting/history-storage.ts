/**
 * Alert History Storage
 * v1.3.0 - Memory + File persistence
 */

import * as fs from "fs/promises";
import * as path from "path";
import { homedir } from "os";
import { createLogger } from "../core/logger.js";
import type {
  Alert,
  AlertHistoryEntry,
  AlertHistoryFilter,
  AlertHistoryStats,
  AlertStatus,
  AlertSeverity,
  HistoryStorageConfig,
} from "./types.js";

/**
 * Alert History Storage
 * Supports memory and file storage modes
 */
export class AlertHistoryStorage {
  private logger = createLogger("history-storage");
  private config: Required<HistoryStorageConfig>;

  // Memory storage
  private memoryStore: AlertHistoryEntry[] = [];

  // Pending writes queue
  private pendingWrites: AlertHistoryEntry[] = [];

  // Batch write timer
  private batchTimer?: NodeJS.Timeout;

  // Stats cache
  private statsCache: AlertHistoryStats | null = null;

  constructor(config: Partial<HistoryStorageConfig> = {}) {
    this.config = {
      storageType: config.storageType ?? "memory",
      filePath: config.filePath ?? path.join(homedir(), ".claw-obs", "alert-history.json"),
      maxMemoryEntries: config.maxMemoryEntries ?? 10000,
      batchWriteInterval: config.batchWriteInterval ?? 5000,
      autoPersist: config.autoPersist ?? true,
    };

    // Load from file on startup
    if (this.config.storageType === "file") {
      this.load().catch((e) => this.logger.warn("Failed to load history:", e));

      // Start batch writer
      if (this.config.autoPersist) {
        this.startBatchWriter();
      }
    }
  }

  // ──────────────────────────────────────────────────────────
  // Storage Operations
  // ──────────────────────────────────────────────────────────

  /**
   * Save single alert
   */
  async save(alert: Alert): Promise<void> {
    const entry: AlertHistoryEntry = {
      ...alert,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      duration: alert.resolvedAt ? alert.resolvedAt - alert.startedAt : undefined,
    };

    this.addToMemory(entry);

    if (this.config.storageType === "file") {
      this.pendingWrites.push(entry);
    }

    this.invalidateStats();
    this.logger.debug(`Alert saved: ${alert.id}`);
  }

  /**
   * Save batch alerts
   */
  async saveBatch(alerts: Alert[]): Promise<void> {
    const entries: AlertHistoryEntry[] = alerts.map((alert) => ({
      ...alert,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      duration: alert.resolvedAt ? alert.resolvedAt - alert.startedAt : undefined,
    }));

    for (const entry of entries) {
      this.addToMemory(entry);
    }

    if (this.config.storageType === "file") {
      this.pendingWrites.push(...entries);
    }

    this.invalidateStats();
    this.logger.debug(`Batch saved: ${alerts.length} alerts`);
  }

  /**
   * Update alert status
   */
  async updateStatus(
    alertId: string,
    status: AlertStatus,
    resolvedAt?: number,
  ): Promise<boolean> {
    const entry = this.memoryStore.find((e) => e.id === alertId);
    if (!entry) return false;

    entry.status = status;
    entry.updatedAt = Date.now();

    if (status === "resolved" && resolvedAt) {
      entry.resolvedAt = resolvedAt;
      entry.duration = resolvedAt - entry.startedAt;
    }

    if (this.config.storageType === "file") {
      this.pendingWrites.push(entry);
    }

    this.invalidateStats();
    return true;
  }

  // ──────────────────────────────────────────────────────────
  // Query Operations
  // ──────────────────────────────────────────────────────────

  /**
   * Query alert history
   */
  async query(filter: AlertHistoryFilter): Promise<AlertHistoryEntry[]> {
    let results = [...this.memoryStore];

    if (filter.startTime !== undefined) {
      results = results.filter((e) => e.startedAt >= filter.startTime!);
    }
    if (filter.endTime !== undefined) {
      results = results.filter((e) => e.startedAt <= filter.endTime!);
    }
    if (filter.status !== undefined) {
      results = results.filter((e) => filter.status!.includes(e.status));
    }
    if (filter.severity !== undefined) {
      results = results.filter((e) => filter.severity!.includes(e.severity));
    }
    if (filter.ruleId !== undefined) {
      results = results.filter((e) => e.ruleId === filter.ruleId);
    }

    const order = filter.order ?? "desc";
    results.sort((a, b) =>
      order === "desc" ? b.startedAt - a.startedAt : a.startedAt - b.startedAt,
    );

    if (filter.limit !== undefined) {
      results = results.slice(0, filter.limit);
    }

    return results;
  }

  /**
   * Get single alert
   */
  async get(alertId: string): Promise<AlertHistoryEntry | null> {
    return this.memoryStore.find((e) => e.id === alertId) ?? null;
  }

  /**
   * Get statistics
   */
  async getStats(): Promise<AlertHistoryStats> {
    if (this.statsCache) return this.statsCache;

    const stats: AlertHistoryStats = {
      total: this.memoryStore.length,
      byStatus: { firing: 0, resolved: 0, pending: 0 },
      bySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
      byRule: {},
      oldestEntry: undefined,
      newestEntry: undefined,
    };

    for (const entry of this.memoryStore) {
      stats.byStatus[entry.status]++;
      stats.bySeverity[entry.severity]++;
      stats.byRule[entry.ruleId] = (stats.byRule[entry.ruleId] ?? 0) + 1;
    }

    if (this.memoryStore.length > 0) {
      stats.oldestEntry = Math.min(...this.memoryStore.map((e) => e.startedAt));
      stats.newestEntry = Math.max(...this.memoryStore.map((e) => e.startedAt));
    }

    this.statsCache = stats;
    return stats;
  }

  // ──────────────────────────────────────────────────────────
  // Persistence Operations
  // ──────────────────────────────────────────────────────────

  /**
   * Persist to file
   */
  async persist(): Promise<void> {
    if (this.config.storageType !== "file") return;

    const filePath = this.config.filePath;
    const dir = path.dirname(filePath);

    try {
      await fs.mkdir(dir, { recursive: true });
    } catch {
      // Directory may exist
    }

    const fileContent = {
      version: "1.0",
      lastUpdated: Date.now(),
      stats: await this.getStats(),
      alerts: this.memoryStore,
    };

    await fs.writeFile(filePath, JSON.stringify(fileContent, null, 2), "utf-8");

    this.pendingWrites = [];
    this.logger.info(`History persisted to ${filePath}`);
  }

  /**
   * Load from file
   */
  async load(): Promise<void> {
    if (this.config.storageType !== "file") return;

    const filePath = this.config.filePath;

    try {
      const content = await fs.readFile(filePath, "utf-8");
      const data = JSON.parse(content);

      if (data.version !== "1.0") {
        this.logger.warn("Unsupported history file version");
        return;
      }

      if (Array.isArray(data.alerts)) {
        this.memoryStore = data.alerts as AlertHistoryEntry[];
        this.logger.info(`Loaded ${this.memoryStore.length} alerts from ${filePath}`);
      }

      this.invalidateStats();
    } catch (e) {
      if ((e as any).code === "ENOENT") {
        this.logger.info("No history file found, starting fresh");
      } else {
        this.logger.error("Failed to load history:", e);
      }
    }
  }

  // ──────────────────────────────────────────────────────────
  // Cleanup Operations
  // ──────────────────────────────────────────────────────────

  /**
   * Cleanup old data
   */
  async cleanup(olderThanMs: number): Promise<number> {
    const cutoff = Date.now() - olderThanMs;
    const before = this.memoryStore.length;

    this.memoryStore = this.memoryStore.filter((e) => e.startedAt >= cutoff);

    const removed = before - this.memoryStore.length;
    this.invalidateStats();

    if (removed > 0 && this.config.storageType === "file") {
      await this.persist();
    }

    this.logger.info(`Cleaned up ${removed} old alerts`);
    return removed;
  }

  /**
   * Clear all history
   */
  async clear(): Promise<void> {
    this.memoryStore = [];
    this.pendingWrites = [];
    this.invalidateStats();

    if (this.config.storageType === "file") {
      await this.persist();
    }

    this.logger.info("History cleared");
  }

  // ──────────────────────────────────────────────────────────
  // Internal Methods
  // ──────────────────────────────────────────────────────────

  private addToMemory(entry: AlertHistoryEntry): void {
    this.memoryStore.push(entry);

    while (this.memoryStore.length > this.config.maxMemoryEntries) {
      this.memoryStore.shift();
    }
  }

  private startBatchWriter(): void {
    this.batchTimer = setInterval(() => {
      if (this.pendingWrites.length > 0) {
        this.persist().catch((e) => this.logger.error("Batch persist failed:", e));
      }
    }, this.config.batchWriteInterval);
  }

  private invalidateStats(): void {
    this.statsCache = null;
  }

  /**
   * Stop batch writer
   */
  stopBatchWriter(): void {
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
      this.batchTimer = undefined;
    }
  }

  /**
   * Close storage
   */
  async close(): Promise<void> {
    this.stopBatchWriter();

    if (this.pendingWrites.length > 0) {
      await this.persist();
    }
  }
}