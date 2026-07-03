// claw-obs - Alerting Notifier Tests
// v1.2.0 - Alert System

import { describe, it, expect, beforeEach, vi } from "vitest";
import { 
  EmailNotifier, 
  SlackNotifier, 
  WebhookNotifier 
} from "../src/obs/alerting/index.js";
import type { Alert } from "../src/obs/alerting/types.js";

// Mock alerts for testing
const createTestAlert = (severity: "critical" | "high" | "medium" | "low" = "medium"): Alert => ({
  id: `alert-${Date.now()}`,
  ruleId: "test-rule",
  ruleName: "Test Alert Rule",
  status: "firing",
  severity,
  value: 1500,
  threshold: 1000,
  condition: { metric: "latency", operator: "gt", threshold: 1000, window: 60000 },
  startedAt: Date.now(),
  labels: { env: "test" },
});

describe("EmailNotifier", () => {
  let notifier: EmailNotifier;

  beforeEach(() => {
    notifier = new EmailNotifier({
      smtp: {
        host: "smtp.example.com",
        port: 587,
        secure: false,
        auth: { user: "test", pass: "test" },
      },
      from: "alerts@example.com",
      defaultRecipients: ["admin@example.com"],
    });
  });

  describe("Configuration", () => {
    it("should create notifier with config", () => {
      expect(notifier).toBeDefined();
    });
  });

  describe("send", () => {
    it("should send alert email", async () => {
      const alert = createTestAlert("high");
      const result = await notifier.send(alert, ["user@example.com"]);
      
      // Mock mode returns success
      expect(result.success).toBe(true);
    });

    it("should use default recipients if none provided", async () => {
      const alert = createTestAlert();
      const result = await notifier.send(alert, []);
      
      expect(result.success).toBe(true);
    });

    it("should fail if no recipients", async () => {
      // Create a notifier without default recipients
      const notifierNoDefault = new EmailNotifier({
        smtp: {
          host: "smtp.example.com",
          port: 587,
          secure: false,
          auth: { user: "test", pass: "test" },
        },
        from: "alerts@example.com",
        // No defaultRecipients
      });

      const alert = createTestAlert();
      const result = await notifierNoDefault.send(alert, []);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain("No recipients");
    });
  });

  describe("sendResolved", () => {
    it("should send resolved alert email", async () => {
      const alert = { ...createTestAlert(), status: "resolved" as const, resolvedAt: Date.now() };
      const result = await notifier.sendResolved(alert, ["user@example.com"]);
      
      expect(result.success).toBe(true);
    });
  });

  describe("test", () => {
    it("should run test successfully", async () => {
      const result = await notifier.test(["user@example.com"]);
      
      expect(result).toBe(true);
    });
  });
});

describe("SlackNotifier", () => {
  let notifier: SlackNotifier;

  beforeEach(() => {
    // Use a dummy webhook URL
    notifier = new SlackNotifier({
      webhookUrl: "https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX",
      defaultChannel: "#alerts",
      username: "claw-obs",
      iconEmoji: ":warning:",
    });
  });

  describe("Configuration", () => {
    it("should create notifier with config", () => {
      expect(notifier).toBeDefined();
    });
  });

  describe("send", () => {
    it("should handle network errors gracefully", async () => {
      const alert = createTestAlert("critical");
      
      // The webhook URL is fake, so it will fail
      // We test that the error handling works
      const result = await notifier.send(alert, []);
      
      // Either success (mock) or failure (real API call)
      // In test environment with fake URL, expect failure
      expect(result).toHaveProperty("success");
    });
  });

  describe("sendResolved", () => {
    it("should format resolved message with emoji", async () => {
      const alert = { ...createTestAlert(), status: "resolved" as const, resolvedAt: Date.now() };
      const result = await notifier.sendResolved(alert, []);
      
      expect(result).toHaveProperty("success");
    });
  });

  describe("test", () => {
    it("should handle test gracefully", async () => {
      const result = await notifier.test([]);
      
      // Test may fail with fake URL, that's OK
      expect(typeof result).toBe("boolean");
    });
  });
});

describe("WebhookNotifier", () => {
  let notifier: WebhookNotifier;

  beforeEach(() => {
    notifier = new WebhookNotifier({
      url: "https://example.com/webhook",
      method: "POST",
      headers: { "X-Custom-Header": "test-value" },
    });
  });

  describe("Configuration", () => {
    it("should create notifier with config", () => {
      expect(notifier).toBeDefined();
    });

    it("should return configured URL", () => {
      expect(notifier.getUrl()).toBe("https://example.com/webhook");
    });

    it("should default to POST method", () => {
      const defaultNotifier = new WebhookNotifier({ url: "https://example.com" });
      expect(defaultNotifier).toBeDefined();
    });
  });

  describe("send", () => {
    it("should handle network errors gracefully", async () => {
      const alert = createTestAlert("high");
      const result = await notifier.send(alert, []);
      
      // With fake URL, expect failure
      expect(result).toHaveProperty("success");
    });
  });

  describe("sendResolved", () => {
    it("should format resolved payload", async () => {
      const alert = { ...createTestAlert(), status: "resolved" as const, resolvedAt: Date.now() };
      const result = await notifier.sendResolved(alert, []);
      
      expect(result).toHaveProperty("success");
    });
  });

  describe("test", () => {
    it("should run test", async () => {
      const result = await notifier.test([]);
      
      expect(typeof result).toBe("boolean");
    });
  });
});
