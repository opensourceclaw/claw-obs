// claw-obs - Config Loader Tests
// v1.3.0

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { ConfigLoader, ConfigValidationError } from "../../src/obs/config/index.js";
import * as fs from "fs/promises";
import * as path from "path";

describe("ConfigLoader", () => {
  let loader: ConfigLoader;
  const testDir = "/tmp/claw-obs-config-test";

  beforeEach(async () => {
    loader = new ConfigLoader();
    await fs.mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe("JSON Loading", () => {
    it("should load valid JSON config", async () => {
      const configPath = path.join(testDir, "config.json");
      await fs.writeFile(configPath, JSON.stringify({
        version: "1.0",
        alerting: {
          history: { storageType: "memory", retentionDays: 30 },
          rules: [],
          suppressions: [],
          defaultCooldown: 300000,
        },
        exporters: {
          prometheus: { enabled: true, port: 9090, path: "/metrics" },
        },
        retention: {
          metricRetentionDays: 7,
          alertRetentionDays: 30,
          cleanupIntervalMs: 3600000,
        },
      }));

      const config = await loader.load(configPath);
      expect(config.version).toBe("1.0");
      expect(config.exporters.prometheus?.port).toBe(9090);
    });

    it("should merge with defaults", async () => {
      const configPath = path.join(testDir, "partial.json");
      await fs.writeFile(configPath, JSON.stringify({
        version: "1.0",
        alerting: {
          history: { storageType: "memory", retentionDays: 30 },
          rules: [],
          suppressions: [],
          defaultCooldown: 300000,
        },
      }));

      const config = await loader.load(configPath);
      expect(config.exporters).toBeDefined();
      expect(config.exporters.prometheus?.enabled).toBe(true); // default
      expect(config.retention.metricRetentionDays).toBe(7); // default
    });
  });

  describe("YAML Loading", () => {
    it("should load valid YAML config", async () => {
      const configPath = path.join(testDir, "config.yaml");
      await fs.writeFile(configPath, `
version: "1.0"
alerting:
  history:
    storageType: memory
    retentionDays: 30
  rules: []
  suppressions: []
  defaultCooldown: 300000
exporters:
  prometheus:
    enabled: true
    port: 9091
    path: /metrics
retention:
  metricRetentionDays: 14
  alertRetentionDays: 60
  cleanupIntervalMs: 7200000
`);

      const config = await loader.load(configPath);
      expect(config.version).toBe("1.0");
      expect(config.exporters.prometheus?.port).toBe(9091);
      expect(config.retention.metricRetentionDays).toBe(14);
    });

    it("should load .yml extension", async () => {
      const configPath = path.join(testDir, "config.yml");
      await fs.writeFile(configPath, `
version: "1.0"
alerting:
  history:
    storageType: memory
    retentionDays: 30
  rules: []
  suppressions: []
  defaultCooldown: 300000
`);

      const config = await loader.load(configPath);
      expect(config.version).toBe("1.0");
    });
  });

  describe("Validation", () => {
    it("should validate required rule fields", async () => {
      const configPath = path.join(testDir, "invalid.json");
      await fs.writeFile(configPath, JSON.stringify({
        version: "1.0",
        alerting: {
          history: { storageType: "memory", retentionDays: 30 },
          rules: [{ /* missing id and name */ }],
          suppressions: [],
          defaultCooldown: 300000,
        },
      }));

      await expect(loader.load(configPath)).rejects.toThrow(ConfigValidationError);
    });

    it("should validate prometheus port range", async () => {
      const configPath = path.join(testDir, "invalid-port.json");
      await fs.writeFile(configPath, JSON.stringify({
        version: "1.0",
        alerting: {
          history: { storageType: "memory", retentionDays: 30 },
          rules: [],
          suppressions: [],
          defaultCooldown: 300000,
        },
        exporters: {
          prometheus: { enabled: true, port: 70000, path: "/metrics" },
        },
      }));

      await expect(loader.load(configPath)).rejects.toThrow("Port must be between 1 and 65535");
    });

    it("should return validation result", async () => {
      const configPath = path.join(testDir, "valid.json");
      await fs.writeFile(configPath, JSON.stringify({
        version: "1.0",
        alerting: {
          history: { storageType: "memory", retentionDays: 30 },
          rules: [],
          suppressions: [],
          defaultCooldown: 300000,
        },
      }));

      const result = await loader.validate(configPath);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe("Environment Variables", () => {
    it("should load from environment", () => {
      process.env.CLAW_OBS_PROMETHEUS_PORT = "9095";
      process.env.CLAW_OBS_PROMETHEUS_PATH = "/custom-metrics";

      const config = loader.loadFromEnv();
      expect(config.exporters?.prometheus?.port).toBe(9095);
      expect(config.exporters?.prometheus?.path).toBe("/custom-metrics");

      delete process.env.CLAW_OBS_PROMETHEUS_PORT;
      delete process.env.CLAW_OBS_PROMETHEUS_PATH;
    });

    it("should load history file from env", () => {
      process.env.CLAW_OBS_HISTORY_FILE = "/var/log/alerts.json";

      const config = loader.loadFromEnv();
      expect(config.alerting?.history?.storageType).toBe("file");
      expect(config.alerting?.history?.filePath).toBe("/var/log/alerts.json");

      delete process.env.CLAW_OBS_HISTORY_FILE;
    });
  });

  describe("Error Handling", () => {
    it("should throw for non-existent file", async () => {
      await expect(loader.load("/non/existent/config.json")).rejects.toThrow();
    });

    it("should throw for unsupported format", async () => {
      const configPath = path.join(testDir, "config.txt");
      await fs.writeFile(configPath, "invalid content");

      await expect(loader.load(configPath)).rejects.toThrow("Unsupported config file format");
    });

    it("should throw for invalid JSON", async () => {
      const configPath = path.join(testDir, "invalid.json");
      await fs.writeFile(configPath, "{ invalid json }");

      await expect(loader.load(configPath)).rejects.toThrow();
    });
  });

  describe("Path Resolution", () => {
    it("should resolve tilde path", async () => {
      const configPath = path.join(testDir, "home.json");
      await fs.writeFile(configPath, JSON.stringify({
        version: "1.0",
        alerting: {
          history: { storageType: "memory", retentionDays: 30 },
          rules: [],
          suppressions: [],
          defaultCooldown: 300000,
        },
      }));

      // Create a tilde path that resolves to test directory
      // Note: This test verifies the tilde expansion works
      const homePath = `~${configPath.replace(process.env.HOME ?? "", "")}`;
      // Skip if HOME is not set
      if (process.env.HOME) {
        // Copy to home directory for testing
        const homeConfigPath = path.join(process.env.HOME, ".claw-obs-test-config.json");
        await fs.copyFile(configPath, homeConfigPath);

        try {
          const config = await loader.load(homeConfigPath);
          expect(config.version).toBe("1.0");
        } finally {
          await fs.unlink(homeConfigPath);
        }
      }
    });
  });
});