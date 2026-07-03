// claw-obs - Metrics Exporter Tests
// v1.3.0

import { describe, it, expect, beforeEach } from "vitest";
import { MetricsExporter, PrometheusExporter, JsonExporter } from "../../src/obs/exporters/index.js";
import type { MetricsData } from "../../src/obs/exporters/types.js";

describe("PrometheusExporter", () => {
  let exporter: PrometheusExporter;

  beforeEach(() => {
    exporter = new PrometheusExporter({ prefix: "claw" });
  });

  const createMetricsData = (): MetricsData => ({
    timestamp: Date.now(),
    tokens: {
      prompt: 1000,
      completion: 500,
      total: 1500,
      calls: 10,
    },
    costs: {
      total: 0.05,
      byModel: {
        "gpt-4": 0.03,
        "gpt-3.5": 0.02,
      },
    },
    latency: {
      count: 10,
      avg: 250,
      p50: 200,
      p95: 400,
      p99: 500,
      min: 100,
      max: 600,
    },
    kvCache: {
      hitRate: 0.75,
      totalTokens: 5000,
      cacheTokens: 3750,
    },
    alerts: {
      firing: 2,
      resolved: 5,
      total: 7,
    },
  });

  describe("Basic Export", () => {
    it("should export metrics in Prometheus format", () => {
      const data = createMetricsData();
      const output = exporter.export(data);

      expect(output).toContain("# TYPE claw_token_usage_prompt_total counter");
      expect(output).toContain("claw_token_usage_prompt_total");
    });

    it("should include help text", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      expect(output).toContain("# HELP claw_token_usage_prompt_total");
    });

    it("should format labels correctly", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      expect(output).toContain('claw_token_usage_prompt_total{type="prompt"}');
    });

    it("should export gauges", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      expect(output).toContain("# TYPE claw_latency_avg_ms gauge");
      expect(output).toContain("claw_latency_avg_ms");
    });

    it("should export cost by model", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      expect(output).toContain('claw_cost_by_model_total{model="gpt-4"}');
    });

    it("should export kv cache metrics", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      expect(output).toContain("claw_kv_cache_hit_rate");
    });

    it("should export alert metrics", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      expect(output).toContain("claw_alert_firing_count");
      expect(output).toContain("claw_alert_resolved_count");
    });
  });

  describe("Content Type", () => {
    it("should return correct content type", () => {
      expect(exporter.getContentType()).toBe("text/plain; version=0.0.4; charset=utf-8");
    });
  });

  describe("Prefix", () => {
    it("should use custom prefix", () => {
      const customExporter = new PrometheusExporter({ prefix: "myapp" });
      const data = createMetricsData();
      const output = customExporter.export(data);
      expect(output).toContain("myapp_token_usage_prompt_total");
    });

    it("should work without prefix", () => {
      const noPrefixExporter = new PrometheusExporter({});
      const data = createMetricsData();
      const output = noPrefixExporter.export(data);
      expect(output).toContain("token_usage_prompt_total");
    });
  });

  describe("Help Text Toggle", () => {
    it("should omit help text when disabled", () => {
      const noHelpExporter = new PrometheusExporter({ prefix: "test", includeHelp: false });
      const data = createMetricsData();
      const output = noHelpExporter.export(data);
      expect(output).not.toContain("# HELP");
    });
  });
});

describe("JsonExporter", () => {
  let exporter: JsonExporter;

  beforeEach(() => {
    exporter = new JsonExporter({});
  });

  const createMetricsData = (): MetricsData => ({
    timestamp: 1704067200000,
    tokens: {
      prompt: 100,
      completion: 50,
      total: 150,
      calls: 5,
    },
    costs: {
      total: 0.01,
      byModel: {},
    },
    latency: {
      count: 5,
      avg: 100,
      p50: 90,
      p95: 150,
      p99: 200,
      min: 50,
      max: 250,
    },
    kvCache: {
      hitRate: 0.8,
      totalTokens: 1000,
      cacheTokens: 800,
    },
    alerts: {
      firing: 1,
      resolved: 2,
      total: 3,
    },
  });

  describe("Basic Export", () => {
    it("should export metrics as JSON", () => {
      const data = createMetricsData();
      const output = exporter.export(data);
      const parsed = JSON.parse(output);

      expect(parsed.metrics.tokens.prompt).toBe(100);
      expect(parsed.timestamp).toBe(1704067200000);
    });

    it("should support pretty print", () => {
      const prettyExporter = new JsonExporter({ prettyPrint: true });
      const data = createMetricsData();
      const output = prettyExporter.export(data);

      expect(output).toContain("\n");
      expect(output).toContain("  ");
    });
  });

  describe("Content Type", () => {
    it("should return correct content type", () => {
      expect(exporter.getContentType()).toBe("application/json; charset=utf-8");
    });
  });
});

describe("MetricsExporter Manager", () => {
  let manager: MetricsExporter;

  beforeEach(() => {
    manager = new MetricsExporter();
  });

  const createMetricsData = (): MetricsData => ({
    timestamp: Date.now(),
    tokens: { prompt: 100, completion: 50, total: 150, calls: 5 },
    costs: { total: 0.01, byModel: {} },
    latency: { count: 5, avg: 100, p50: 90, p95: 150, p99: 200, min: 50, max: 250 },
    kvCache: { hitRate: 0.8, totalTokens: 1000, cacheTokens: 800 },
    alerts: { firing: 1, resolved: 2, total: 3 },
  });

  it("should register exporters", () => {
    manager.registerExporter("prometheus", new PrometheusExporter({}));
    expect(manager.getExporterNames()).toContain("prometheus");
  });

  it("should get exporter", () => {
    manager.registerExporter("prometheus", new PrometheusExporter({}));
    const exporter = manager.getExporter("prometheus");
    expect(exporter).toBeDefined();
  });

  it("should remove exporter", () => {
    manager.registerExporter("prometheus", new PrometheusExporter({}));
    expect(manager.removeExporter("prometheus")).toBe(true);
    expect(manager.getExporterNames()).not.toContain("prometheus");
  });

  it("should export to specific exporter", () => {
    manager.registerExporter("prometheus", new PrometheusExporter({ prefix: "test" }));

    const data = createMetricsData();
    const result = manager.export("prometheus", data);

    expect(result).toContain("test_token_usage_prompt_total");
  });

  it("should return null for non-existent exporter", () => {
    const result = manager.export("non-existent", createMetricsData());
    expect(result).toBeNull();
  });

  it("should return content type", () => {
    manager.registerExporter("prometheus", new PrometheusExporter({}));
    const contentType = manager.getContentType("prometheus");
    expect(contentType).toBe("text/plain; version=0.0.4; charset=utf-8");
  });
});