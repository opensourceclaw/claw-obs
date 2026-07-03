// claw-obs - Alert Suppression Tests
// v1.3.0

import { describe, it, expect, beforeEach } from "vitest";
import { AlertSuppression } from "../../src/obs/alerting/suppression.js";
import type { SuppressionRule } from "../../src/obs/alerting/suppression.js";

describe("AlertSuppression", () => {
  let suppression: AlertSuppression;

  beforeEach(() => {
    suppression = new AlertSuppression();
  });

  describe("Suppression Management", () => {
    it("should add suppression", () => {
      const rule = suppression.addSuppression("rule-1", 3600000, "Maintenance window");

      expect(rule.id).toBeDefined();
      expect(rule.ruleId).toBe("rule-1");
      expect(rule.duration).toBe(3600000);
      expect(rule.reason).toBe("Maintenance window");
      expect(rule.enabled).toBe(true);
    });

    it("should use default duration if not specified", () => {
      const rule = suppression.addSuppression("rule-2");
      expect(rule.duration).toBe(3600000); // 1 hour default
    });

    it("should remove suppression", () => {
      const rule = suppression.addSuppression("rule-1");
      expect(suppression.removeSuppression(rule.id)).toBe(true);
      expect(suppression.getSuppression(rule.id)).toBeUndefined();
    });

    it("should return false when removing non-existent suppression", () => {
      expect(suppression.removeSuppression("non-existent")).toBe(false);
    });

    it("should enable suppression", () => {
      const rule = suppression.addSuppression("rule-1");
      suppression.disableSuppression(rule.id);
      expect(suppression.enableSuppression(rule.id)).toBe(true);

      const retrieved = suppression.getSuppression(rule.id);
      expect(retrieved?.enabled).toBe(true);
    });

    it("should disable suppression", () => {
      const rule = suppression.addSuppression("rule-1");
      expect(suppression.disableSuppression(rule.id)).toBe(true);

      const retrieved = suppression.getSuppression(rule.id);
      expect(retrieved?.enabled).toBe(false);
    });

    it("should get all suppressions", () => {
      suppression.addSuppression("rule-1");
      suppression.addSuppression("rule-2");

      const all = suppression.getAllSuppressions();
      expect(all).toHaveLength(2);
    });

    it("should get suppressions for a rule", () => {
      suppression.addSuppression("rule-1");
      suppression.addSuppression("rule-2");
      suppression.addSuppression("rule-1");

      const forRule = suppression.getSuppressionsForRule("rule-1");
      expect(forRule).toHaveLength(2);
    });
  });

  describe("Suppression Check", () => {
    it("should detect active suppression", () => {
      suppression.addSuppression("rule-1", 3600000);

      const result = suppression.checkSuppression("rule-1");
      expect(result.suppressed).toBe(true);
      expect(result.rule).toBeDefined();
      expect(result.remainingMs).toBeGreaterThan(0);
    });

    it("should return not suppressed for non-existent rule", () => {
      const result = suppression.checkSuppression("non-existent");
      expect(result.suppressed).toBe(false);
    });

    it("should not suppress if disabled", () => {
      const rule = suppression.addSuppression("rule-1", 3600000);
      suppression.disableSuppression(rule.id);

      const result = suppression.checkSuppression("rule-1");
      expect(result.suppressed).toBe(false);
    });

    it("should not suppress if expired", () => {
      // Add suppression with very short duration
      const rule = suppression.addSuppression("rule-1", 1); // 1ms
      suppression.getSuppression(rule.id); // Wait a moment

      // Wait for expiration
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          const result = suppression.checkSuppression("rule-1");
          expect(result.suppressed).toBe(false);
          resolve();
        }, 10);
      });
    });

    it("should check isSuppressed shortcut", () => {
      suppression.addSuppression("rule-1", 3600000);
      expect(suppression.isSuppressed("rule-1")).toBe(true);
      expect(suppression.isSuppressed("rule-2")).toBe(false);
    });
  });

  describe("Cleanup", () => {
    it("should cleanup expired suppressions", async () => {
      suppression.addSuppression("rule-1", 1); // expires quickly
      suppression.addSuppression("rule-2", 3600000); // long duration

      // Wait for first to expire
      await new Promise((resolve) => setTimeout(resolve, 10));

      const removed = suppression.cleanupExpired();
      expect(removed).toBe(1);

      const remaining = suppression.getAllSuppressions();
      expect(remaining).toHaveLength(1);
      expect(remaining[0].ruleId).toBe("rule-2");
    });

    it("should clear all suppressions", () => {
      suppression.addSuppression("rule-1");
      suppression.addSuppression("rule-2");

      suppression.clearAll();
      expect(suppression.getSuppressionCount()).toBe(0);
    });
  });

  describe("Stats", () => {
    it("should return suppression count", () => {
      suppression.addSuppression("rule-1");
      suppression.addSuppression("rule-2");
      expect(suppression.getSuppressionCount()).toBe(2);
    });

    it("should return active suppression count", () => {
      suppression.addSuppression("rule-1", 3600000);
      suppression.addSuppression("rule-2", 3600000);
      const rule3 = suppression.addSuppression("rule-3", 3600000);
      suppression.disableSuppression(rule3.id);

      expect(suppression.getActiveSuppressionCount()).toBe(2);
    });

    it("should return detailed stats", () => {
      suppression.addSuppression("rule-1", 3600000);
      const rule2 = suppression.addSuppression("rule-2", 1);
      suppression.disableSuppression(rule2.id);

      const stats = suppression.getStats();
      expect(stats.total).toBe(2);
      expect(stats.active).toBe(1);
      expect(stats.disabled).toBe(1);
    });
  });

  describe("Max Suppressions", () => {
    it("should enforce max suppressions limit", () => {
      const limitedSuppression = new AlertSuppression({ maxSuppressions: 5 });

      for (let i = 0; i < 10; i++) {
        limitedSuppression.addSuppression(`rule-${i}`, 3600000);
      }

      expect(limitedSuppression.getSuppressionCount()).toBeLessThanOrEqual(5);
    });
  });
});