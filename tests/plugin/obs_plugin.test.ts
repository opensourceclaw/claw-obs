import { describe, it, expect } from "vitest";
import { AlertEngine } from "../../src/alerting/engine";
import { MetricsAggregator } from "../../src/metrics/aggregator";
import plugin from "../../openclaw_plugin/index";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

describe("claw-obs plugin entry", () => {
  it("is a definePluginEntry module with id claw-obs", () => {
    expect(typeof plugin).toBe("object");
    expect(plugin).toHaveProperty("id", "claw-obs");
    expect(typeof (plugin as { register?: unknown }).register).toBe("function");
  });

  it("alerting engine adds rules and evaluates", () => {
    const engine = new AlertEngine();
    engine.addRule({ id: "r1", metric: "latency", threshold: 100, comparison: "gt", severity: "warning", cooldownMs: 0 });
    const events = engine.evaluate("latency", 150);
    expect(events).toHaveLength(1);
    expect(engine.getStats().total).toBe(1);
  });

  it("metrics aggregator collects and aggregates", () => {
    const agg = new MetricsAggregator();
    agg.collect("agent-a", { cpu: 10 });
    agg.collect("agent-b", { cpu: 30 });
    const result = agg.aggregate();
    expect(result.cpu).toEqual({ min: 10, max: 30, avg: 20 });
    expect(agg.exportDashboard().components).toHaveLength(2);
  });
});
