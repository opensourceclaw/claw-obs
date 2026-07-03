// claw-obs - Alerting Tests
// v1.2.0 - Alert System

import { describe, it, expect, beforeEach } from "vitest";
import { AlertRuleEngine, AlertManager } from "../src/obs/alerting/index.js";
import type { AlertRule, MetricsSnapshot } from "../src/obs/alerting/types.js";

describe("AlertRuleEngine", () => {
  let engine: AlertRuleEngine;

  beforeEach(() => {
    engine = new AlertRuleEngine();
  });

  describe("Rule Management", () => {
    it("should add a rule", () => {
      const rule: AlertRule = {
        id: "test-1",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 300000,
      };

      engine.addRule(rule);
      expect(engine.getRule("test-1")).toBeDefined();
    });

    it("should remove a rule", () => {
      const rule: AlertRule = {
        id: "test-2",
        name: "Test Rule",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "medium",
        enabled: true,
        cooldown: 300000,
      };

      engine.addRule(rule);
      expect(engine.removeRule("test-2")).toBe(true);
      expect(engine.getRule("test-2")).toBeUndefined();
    });

    it("should enable/disable rules", () => {
      const rule: AlertRule = {
        id: "test-3",
        name: "Test Rule",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "medium",
        enabled: true,
        cooldown: 300000,
      };

      engine.addRule(rule);
      expect(engine.disableRule("test-3")).toBe(true);
      expect(engine.getEnabledRules().length).toBe(0);

      expect(engine.enableRule("test-3")).toBe(true);
      expect(engine.getEnabledRules().length).toBe(1);
    });

    it("should create rule with factory method", () => {
      const rule = AlertRuleEngine.createRule(
        "test-4",
        "High Error Rate",
        "error_rate",
        "gt",
        0.05,
        "high"
      );

      expect(rule.id).toBe("test-4");
      expect(rule.condition.metric).toBe("error_rate");
      expect(rule.condition.operator).toBe("gt");
      expect(rule.condition.threshold).toBe(0.05);
      expect(rule.severity).toBe("high");
    });
  });

  describe("Rule Evaluation", () => {
    it("should trigger alert when latency exceeds threshold", () => {
      const rule: AlertRule = {
        id: "test-5",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 300000,
      };

      engine.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p50: 500, p95: 1500, p99: 2000 },
        },
      };

      const result = engine.evaluateRule(rule, snapshot);
      expect(result.triggered).toBe(true);
      expect(result.value).toBe(2000); // p99
    });

    it("should not trigger when latency is below threshold", () => {
      const rule: AlertRule = {
        id: "test-6",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 300000,
      };

      engine.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p50: 200, p95: 500, p99: 800 },
        },
      };

      const result = engine.evaluateRule(rule, snapshot);
      expect(result.triggered).toBe(false);
    });

    it("should trigger on error rate threshold", () => {
      const rule: AlertRule = {
        id: "test-7",
        name: "High Error Rate",
        condition: { metric: "error_rate", operator: "gt", threshold: 0.05, window: 60000 },
        severity: "critical",
        enabled: true,
        cooldown: 300000,
      };

      engine.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          error_rate: 0.1,
        },
      };

      const result = engine.evaluateRule(rule, snapshot);
      expect(result.triggered).toBe(true);
    });

    it("should evaluate all enabled rules", () => {
      const rule1: AlertRule = {
        id: "test-8",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 300000,
      };

      const rule2: AlertRule = {
        id: "test-9",
        name: "High Error Rate",
        condition: { metric: "error_rate", operator: "gt", threshold: 0.05, window: 60000 },
        severity: "critical",
        enabled: true,
        cooldown: 300000,
      };

      const rule3: AlertRule = {
        id: "test-10",
        name: "Disabled Rule",
        condition: { metric: "cost", operator: "gt", threshold: 100, window: 60000 },
        severity: "medium",
        enabled: false,
        cooldown: 300000,
      };

      engine.addRule(rule1);
      engine.addRule(rule2);
      engine.addRule(rule3);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 1500 },
          error_rate: 0.01,
        },
      };

      const results = engine.evaluateAll(snapshot);
      expect(results.length).toBe(2); // Only enabled rules
    });
  });
});

describe("AlertManager", () => {
  let manager: AlertManager;

  beforeEach(() => {
    manager = new AlertManager({ cooldown: 1000, maxHistory: 100 });
  });

  describe("Rule Management", () => {
    it("should add rules via manager", () => {
      const rule: AlertRule = {
        id: "m-test-1",
        name: "Test Rule",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 1000,
      };

      manager.addRule(rule);
      expect(manager.getRule("m-test-1")).toBeDefined();
    });
  });

  describe("Alert Checking", () => {
    it("should create alert when threshold exceeded", () => {
      const rule: AlertRule = {
        id: "m-test-2",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 1000,
      };

      manager.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 2000 },
        },
      };

      const alerts = manager.check(snapshot);
      expect(alerts.length).toBe(1);
      expect(alerts[0].ruleId).toBe("m-test-2");
      expect(alerts[0].status).toBe("firing");
    });

    it("should respect cooldown period", async () => {
      const rule: AlertRule = {
        id: "m-test-3",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 2000, // 2 second cooldown
      };

      manager.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 2000 },
        },
      };

      // First check
      const alerts1 = manager.check(snapshot);
      expect(alerts1.length).toBe(1);

      // Second check within cooldown - should not create new alert
      const alerts2 = manager.check(snapshot);
      expect(alerts2.length).toBe(0);
    });

    it("should get active alerts", () => {
      const rule: AlertRule = {
        id: "m-test-4",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 1000,
      };

      manager.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 2000 },
        },
      };

      manager.check(snapshot);
      const activeAlerts = manager.getActiveAlerts();
      expect(activeAlerts.length).toBe(1);
    });

    it("should resolve alerts", () => {
      const rule: AlertRule = {
        id: "m-test-5",
        name: "High Latency",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 1000,
      };

      manager.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 2000 },
        },
      };

      const alerts = manager.check(snapshot);
      expect(alerts.length).toBe(1);

      const alertId = alerts[0].id;
      expect(manager.resolveAlert(alertId)).toBe(true);
      
      const alert = manager.getAlert(alertId);
      expect(alert?.status).toBe("resolved");
      expect(alert?.resolvedAt).toBeDefined();
    });
  });

  describe("Statistics", () => {
    it("should track alert statistics", () => {
      const rule: AlertRule = {
        id: "m-test-6",
        name: "Test Rule",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 1000,
      };

      manager.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 2000 },
        },
      };

      manager.check(snapshot);
      
      const stats = manager.getStats();
      expect(stats.totalAlerts).toBe(1);
      expect(stats.firing).toBe(1);
      expect(stats.bySeverity.high).toBe(1);
    });

    it("should provide alert history", () => {
      const rule: AlertRule = {
        id: "m-test-7",
        name: "Test Rule",
        condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
        severity: "high",
        enabled: true,
        cooldown: 1000,
      };

      manager.addRule(rule);

      const snapshot: MetricsSnapshot = {
        timestamp: Date.now(),
        metrics: {
          latency: { p99: 2000 },
        },
      };

      manager.check(snapshot);
      
      const history = manager.getHistory();
      expect(history.length).toBe(1);
    });
  });
});
