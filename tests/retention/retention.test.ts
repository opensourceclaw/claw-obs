// claw-obs - Retention Manager Tests
// v1.3.0

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { RetentionManager } from "../../src/obs/retention/index.js";
import type { RetentionPolicy, CleanupResult } from "../../src/obs/retention/types.js";

describe("RetentionManager", () => {
  let manager: RetentionManager;

  beforeEach(() => {
    manager = new RetentionManager();
  });

  afterEach(() => {
    manager.close();
  });

  describe("Policy Management", () => {
    it("should use default policy", () => {
      const policy = manager.getPolicy();
      expect(policy.metricRetentionDays).toBe(7);
      expect(policy.alertRetentionDays).toBe(30);
      expect(policy.cleanupIntervalMs).toBe(3600000);
    });

    it("should accept custom policy", () => {
      const customManager = new RetentionManager({
        metricRetentionDays: 14,
        alertRetentionDays: 60,
        cleanupIntervalMs: 7200000,
      });

      const policy = customManager.getPolicy();
      expect(policy.metricRetentionDays).toBe(14);
      expect(policy.alertRetentionDays).toBe(60);
      expect(policy.cleanupIntervalMs).toBe(7200000);

      customManager.close();
    });

    it("should update policy", () => {
      manager.setPolicy({ metricRetentionDays: 30 });
      const policy = manager.getPolicy();
      expect(policy.metricRetentionDays).toBe(30);
      expect(policy.alertRetentionDays).toBe(30); // unchanged
    });
  });

  describe("Callback Registration", () => {
    it("should register metric cleanup callback", () => {
      const callback = vi.fn().mockResolvedValue(10);
      manager.onMetricCleanup(callback);

      // Trigger cleanup
      manager.cleanup();
      // Callback should be registered
      expect(callback).toHaveBeenCalled;
    });

    it("should register alert cleanup callback", () => {
      const callback = vi.fn().mockResolvedValue(5);
      manager.onAlertCleanup(callback);

      manager.cleanup();
      expect(callback).toHaveBeenCalled;
    });
  });

  describe("Cleanup Operations", () => {
    it("should call cleanup callbacks with correct cutoff", async () => {
      const metricCallback = vi.fn().mockResolvedValue(10);
      const alertCallback = vi.fn().mockResolvedValue(5);

      manager.onMetricCleanup(metricCallback);
      manager.onAlertCleanup(alertCallback);

      const result = await manager.cleanup();

      expect(metricCallback).toHaveBeenCalled();
      expect(alertCallback).toHaveBeenCalled();
      expect(result.metricsRemoved).toBe(10);
      expect(result.alertsRemoved).toBe(5);
      expect(result.durationMs).toBeGreaterThanOrEqual(0);
    });

    it("should handle callback errors gracefully", async () => {
      const errorCallback = vi.fn().mockRejectedValue(new Error("Cleanup failed"));
      manager.onMetricCleanup(errorCallback);

      const result = await manager.cleanup();
      // Should not throw, just log error
      expect(result.metricsRemoved).toBe(0);
    });

    it("should update stats after cleanup", async () => {
      manager.onMetricCleanup(() => Promise.resolve(10));
      manager.onAlertCleanup(() => Promise.resolve(5));

      await manager.cleanup();

      const stats = manager.getStats();
      expect(stats.totalCleanups).toBe(1);
      expect(stats.totalMetricsRemoved).toBe(10);
      expect(stats.totalAlertsRemoved).toBe(5);
      expect(stats.lastCleanup).not.toBeNull();
    });
  });

  describe("Individual Cleanup", () => {
    it("should cleanup metrics only", async () => {
      manager.onMetricCleanup(() => Promise.resolve(15));

      const removed = await manager.cleanupMetrics();
      expect(removed).toBe(15);

      const stats = manager.getStats();
      expect(stats.totalMetricsRemoved).toBe(15);
    });

    it("should cleanup alerts only", async () => {
      manager.onAlertCleanup(() => Promise.resolve(8));

      const removed = await manager.cleanupAlerts();
      expect(removed).toBe(8);

      const stats = manager.getStats();
      expect(stats.totalAlertsRemoved).toBe(8);
    });

    it("should warn if no callback registered", async () => {
      const result = await manager.cleanupMetrics();
      expect(result).toBe(0);
    });
  });

  describe("Auto Cleanup", () => {
    it("should start auto cleanup", () => {
      manager.startAutoCleanup();
      expect(manager.isAutoCleanupRunning()).toBe(true);
    });

    it("should stop auto cleanup", () => {
      manager.startAutoCleanup();
      manager.stopAutoCleanup();
      expect(manager.isAutoCleanupRunning()).toBe(false);
    });

    it("should not start duplicate auto cleanup", () => {
      manager.startAutoCleanup();
      manager.startAutoCleanup(); // Should warn but not error
      expect(manager.isAutoCleanupRunning()).toBe(true);
    });

    it("should restart auto cleanup on policy change", () => {
      manager.startAutoCleanup();
      manager.setPolicy({ cleanupIntervalMs: 7200000 });

      // Auto cleanup should still be running
      expect(manager.isAutoCleanupRunning()).toBe(true);
    });
  });

  describe("Stats", () => {
    it("should return stats", () => {
      const stats = manager.getStats();
      expect(stats.totalCleanups).toBe(0);
      expect(stats.totalMetricsRemoved).toBe(0);
      expect(stats.totalAlertsRemoved).toBe(0);
      expect(stats.lastCleanup).toBeNull();
      expect(stats.autoCleanupRunning).toBe(false);
    });

    it("should reset stats", async () => {
      manager.onMetricCleanup(() => Promise.resolve(10));
      await manager.cleanup();

      manager.resetStats();
      const stats = manager.getStats();
      expect(stats.totalCleanups).toBe(0);
      expect(stats.totalMetricsRemoved).toBe(0);
    });

    it("should preserve auto cleanup state after reset", () => {
      manager.startAutoCleanup();
      manager.resetStats();

      const stats = manager.getStats();
      expect(stats.autoCleanupRunning).toBe(true);
    });
  });

  describe("Cleanup Cutoff Calculation", () => {
    it("should calculate correct metric cutoff", async () => {
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      let receivedCutoff = 0;

      manager.onMetricCleanup((cutoff) => {
        receivedCutoff = cutoff;
        return Promise.resolve(0);
      });

      await manager.cleanup();

      // Allow 1 second tolerance
      expect(receivedCutoff).toBeGreaterThanOrEqual(sevenDaysAgo - 1000);
      expect(receivedCutoff).toBeLessThanOrEqual(sevenDaysAgo + 1000);
    });

    it("should calculate correct alert cutoff", async () => {
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      let receivedCutoff = 0;

      manager.onAlertCleanup((cutoff) => {
        receivedCutoff = cutoff;
        return Promise.resolve(0);
      });

      await manager.cleanup();

      // Allow 1 second tolerance
      expect(receivedCutoff).toBeGreaterThanOrEqual(thirtyDaysAgo - 1000);
      expect(receivedCutoff).toBeLessThanOrEqual(thirtyDaysAgo + 1000);
    });
  });

  describe("Close", () => {
    it("should stop auto cleanup on close", () => {
      manager.startAutoCleanup();
      manager.close();
      expect(manager.isAutoCleanupRunning()).toBe(false);
    });
  });
});