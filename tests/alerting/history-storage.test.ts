// claw-obs - Alert History Storage Tests
// v1.3.0

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { AlertHistoryStorage } from "../../src/obs/alerting/history-storage.js";
import type { Alert, AlertHistoryFilter, AlertHistoryStats } from "../../src/obs/alerting/types.js";
import * as fs from "fs/promises";
import * as path from "path";

describe("AlertHistoryStorage", () => {
  let storage: AlertHistoryStorage;

  beforeEach(() => {
    storage = new AlertHistoryStorage({ storageType: "memory" });
  });

  afterEach(async () => {
    await storage.close();
  });

  const createTestAlert = (overrides: Partial<Alert> = {}): Alert => ({
    id: "alert-1",
    ruleId: "rule-1",
    ruleName: "Test Rule",
    severity: "high",
    status: "firing",
    message: "Test alert message",
    startedAt: Date.now(),
    ...overrides,
  });

  describe("Memory Storage", () => {
    it("should save and retrieve alerts", async () => {
      const alert = createTestAlert();
      await storage.save(alert);

      const entries = await storage.query({});
      expect(entries).toHaveLength(1);
      expect(entries[0].id).toBe("alert-1");
    });

    it("should save batch alerts", async () => {
      const alerts = [
        createTestAlert({ id: "alert-1" }),
        createTestAlert({ id: "alert-2" }),
        createTestAlert({ id: "alert-3" }),
      ];

      await storage.saveBatch(alerts);
      const result = await storage.query({});
      expect(result).toHaveLength(3);
    });

    it("should query by rule ID", async () => {
      await storage.save(createTestAlert({ ruleId: "rule-a", id: "1" }));
      await storage.save(createTestAlert({ ruleId: "rule-b", id: "2" }));
      await storage.save(createTestAlert({ ruleId: "rule-a", id: "3" }));

      const filter: AlertHistoryFilter = { ruleId: "rule-a" };
      const result = await storage.query(filter);
      expect(result).toHaveLength(2);
    });

    it("should query by severity", async () => {
      await storage.save(createTestAlert({ severity: "critical", id: "1" }));
      await storage.save(createTestAlert({ severity: "high", id: "2" }));
      await storage.save(createTestAlert({ severity: "critical", id: "3" }));

      const filter: AlertHistoryFilter = { severity: ["critical"] };
      const result = await storage.query(filter);
      expect(result).toHaveLength(2);
    });

    it("should query by status", async () => {
      await storage.save(createTestAlert({ status: "firing", id: "1" }));
      await storage.save(createTestAlert({ status: "resolved", id: "2" }));

      const filter: AlertHistoryFilter = { status: ["firing"] };
      const result = await storage.query(filter);
      expect(result).toHaveLength(1);
      expect(result[0].status).toBe("firing");
    });

    it("should query by time range", async () => {
      const now = Date.now();
      await storage.save(createTestAlert({ startedAt: now - 10000, id: "1" }));
      await storage.save(createTestAlert({ startedAt: now - 5000, id: "2" }));
      await storage.save(createTestAlert({ startedAt: now, id: "3" }));

      const filter: AlertHistoryFilter = {
        startTime: now - 8000,
        endTime: now + 1000,
      };
      const result = await storage.query(filter);
      expect(result).toHaveLength(2);
    });

    it("should limit results", async () => {
      for (let i = 0; i < 10; i++) {
        await storage.save(createTestAlert({ id: `alert-${i}` }));
      }

      const result = await storage.query({ limit: 5 });
      expect(result).toHaveLength(5);
    });

    it("should return stats", async () => {
      await storage.save(createTestAlert({ severity: "critical", status: "firing" }));
      await storage.save(createTestAlert({ severity: "high", status: "resolved" }));

      const stats = await storage.getStats();
      expect(stats.total).toBe(2);
      expect(stats.byStatus.firing).toBe(1);
      expect(stats.byStatus.resolved).toBe(1);
    });

    it("should clear all entries", async () => {
      await storage.save(createTestAlert());
      await storage.save(createTestAlert({ id: "alert-2" }));

      await storage.clear();
      const result = await storage.query({});
      expect(result).toHaveLength(0);
    });

    it("should cleanup old entries", async () => {
      const oldTimestamp = Date.now() - 8 * 24 * 60 * 60 * 1000; // 8 days ago
      await storage.save(createTestAlert({ startedAt: oldTimestamp, id: "old" }));
      await storage.save(createTestAlert({ id: "new" }));

      const removed = await storage.cleanup(7 * 24 * 60 * 60 * 1000); // 7 days in ms
      expect(removed).toBe(1);

      const remaining = await storage.query({});
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe("new");
    });

    it("should get single alert by ID", async () => {
      await storage.save(createTestAlert({ id: "test-alert" }));

      const alert = await storage.get("test-alert");
      expect(alert).not.toBeNull();
      expect(alert?.id).toBe("test-alert");
    });

    it("should update alert status", async () => {
      await storage.save(createTestAlert({ id: "test-alert", status: "firing" }));

      const updated = await storage.updateStatus("test-alert", "resolved", Date.now());
      expect(updated).toBe(true);

      const alert = await storage.get("test-alert");
      expect(alert?.status).toBe("resolved");
    });
  });

  describe("File Storage", () => {
    const testFile = path.join("/tmp", `alert-history-${Date.now()}.json`);

    afterEach(async () => {
      try {
        await fs.unlink(testFile);
      } catch {
        // ignore
      }
    });

    it("should persist to file", async () => {
      const fileStorage = new AlertHistoryStorage({
        storageType: "file",
        filePath: testFile,
        batchWriteInterval: 100,
        autoPersist: false,
      });

      await fileStorage.save(createTestAlert());
      await fileStorage.persist();

      const content = await fs.readFile(testFile, "utf-8");
      const data = JSON.parse(content);
      expect(data.alerts).toHaveLength(1);

      await fileStorage.close();
    });

    it("should load from file", async () => {
      // Write initial data
      const initialData = {
        version: "1.0",
        lastUpdated: Date.now(),
        stats: { total: 1, byStatus: { firing: 0, resolved: 0, pending: 0 }, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byRule: {} },
        alerts: [createTestAlert({ id: "loaded" })],
      };
      await fs.mkdir(path.dirname(testFile), { recursive: true });
      await fs.writeFile(testFile, JSON.stringify(initialData));

      const fileStorage = new AlertHistoryStorage({
        storageType: "file",
        filePath: testFile,
        autoPersist: false,
      });

      // Wait for load
      await new Promise((r) => setTimeout(r, 50));

      const entries = await fileStorage.query({});
      expect(entries).toHaveLength(1);
      expect(entries[0].id).toBe("loaded");

      await fileStorage.close();
    });
  });
});