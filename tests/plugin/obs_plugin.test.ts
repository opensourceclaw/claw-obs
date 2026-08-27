import { describe, it, expect } from "vitest";
import { ObsPlugin, type OpenClawPlugin } from "../../openclaw_plugin/index";

describe("ObsPlugin entry", () => {
  it("implements OpenClawPlugin interface", () => {
    const p = new ObsPlugin();
    expect((p as OpenClawPlugin).id).toBe("claw-obs");
    expect((p as OpenClawPlugin).version).toBe("2.4.1");
    expect((p as OpenClawPlugin).kind).toBe("observability");
  });

  it("initialize and shutdown resolve", async () => {
    const p = new ObsPlugin();
    await expect(p.initialize({ enabled: true })).resolves.toBeUndefined();
    await expect(p.shutdown()).resolves.toBeUndefined();
  });

  it("wraps alerting capability", () => {
    const p = new ObsPlugin();
    p.addAlertRule({ id: "r1", metric: "latency", threshold: 100, comparison: "gt", severity: "warning", cooldownMs: 0 });
    const events = p.evaluateAlerts("latency", 150);
    expect(events).toHaveLength(1);
    expect(p.alertStats().total).toBe(1);
  });

  it("wraps metrics capability", () => {
    const p = new ObsPlugin();
    p.collectMetrics("agent-a", { cpu: 10 });
    p.collectMetrics("agent-b", { cpu: 30 });
    const agg = p.aggregateMetrics();
    expect(agg.cpu).toEqual({ min: 10, max: 30, avg: 20 });
    expect(p.exportDashboard().components).toHaveLength(2);
  });
});
