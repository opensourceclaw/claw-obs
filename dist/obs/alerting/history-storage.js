"use strict";
/**
 * Alert History Storage
 * v1.3.0 - Memory + File persistence
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertHistoryStorage = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const os_1 = require("os");
const logger_js_1 = require("../core/logger.js");
/**
 * Alert History Storage
 * Supports memory and file storage modes
 */
class AlertHistoryStorage {
    logger = (0, logger_js_1.createLogger)("history-storage");
    config;
    // Memory storage
    memoryStore = [];
    // Pending writes queue
    pendingWrites = [];
    // Batch write timer
    batchTimer;
    // Stats cache
    statsCache = null;
    constructor(config = {}) {
        this.config = {
            storageType: config.storageType ?? "memory",
            filePath: config.filePath ?? path.join((0, os_1.homedir)(), ".claw-obs", "alert-history.json"),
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
    async save(alert) {
        const entry = {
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
    async saveBatch(alerts) {
        const entries = alerts.map((alert) => ({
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
    async updateStatus(alertId, status, resolvedAt) {
        const entry = this.memoryStore.find((e) => e.id === alertId);
        if (!entry)
            return false;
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
    async query(filter) {
        let results = [...this.memoryStore];
        if (filter.startTime !== undefined) {
            results = results.filter((e) => e.startedAt >= filter.startTime);
        }
        if (filter.endTime !== undefined) {
            results = results.filter((e) => e.startedAt <= filter.endTime);
        }
        if (filter.status !== undefined) {
            results = results.filter((e) => filter.status.includes(e.status));
        }
        if (filter.severity !== undefined) {
            results = results.filter((e) => filter.severity.includes(e.severity));
        }
        if (filter.ruleId !== undefined) {
            results = results.filter((e) => e.ruleId === filter.ruleId);
        }
        const order = filter.order ?? "desc";
        results.sort((a, b) => order === "desc" ? b.startedAt - a.startedAt : a.startedAt - b.startedAt);
        if (filter.limit !== undefined) {
            results = results.slice(0, filter.limit);
        }
        return results;
    }
    /**
     * Get single alert
     */
    async get(alertId) {
        return this.memoryStore.find((e) => e.id === alertId) ?? null;
    }
    /**
     * Get statistics
     */
    async getStats() {
        if (this.statsCache)
            return this.statsCache;
        const stats = {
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
    async persist() {
        if (this.config.storageType !== "file")
            return;
        const filePath = this.config.filePath;
        const dir = path.dirname(filePath);
        try {
            await fs.mkdir(dir, { recursive: true });
        }
        catch {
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
    async load() {
        if (this.config.storageType !== "file")
            return;
        const filePath = this.config.filePath;
        try {
            const content = await fs.readFile(filePath, "utf-8");
            const data = JSON.parse(content);
            if (data.version !== "1.0") {
                this.logger.warn("Unsupported history file version");
                return;
            }
            if (Array.isArray(data.alerts)) {
                this.memoryStore = data.alerts;
                this.logger.info(`Loaded ${this.memoryStore.length} alerts from ${filePath}`);
            }
            this.invalidateStats();
        }
        catch (e) {
            if (e.code === "ENOENT") {
                this.logger.info("No history file found, starting fresh");
            }
            else {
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
    async cleanup(olderThanMs) {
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
    async clear() {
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
    addToMemory(entry) {
        this.memoryStore.push(entry);
        while (this.memoryStore.length > this.config.maxMemoryEntries) {
            this.memoryStore.shift();
        }
    }
    startBatchWriter() {
        this.batchTimer = setInterval(() => {
            if (this.pendingWrites.length > 0) {
                this.persist().catch((e) => this.logger.error("Batch persist failed:", e));
            }
        }, this.config.batchWriteInterval);
    }
    invalidateStats() {
        this.statsCache = null;
    }
    /**
     * Stop batch writer
     */
    stopBatchWriter() {
        if (this.batchTimer) {
            clearInterval(this.batchTimer);
            this.batchTimer = undefined;
        }
    }
    /**
     * Close storage
     */
    async close() {
        this.stopBatchWriter();
        if (this.pendingWrites.length > 0) {
            await this.persist();
        }
    }
}
exports.AlertHistoryStorage = AlertHistoryStorage;
