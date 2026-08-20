/**
 * claw-obs — openclaw tool registration tests (B-OBS-1)
 */
import { describe, it, expect, beforeEach } from "vitest";
import { ObsPlugin, type OpenClawPluginApi, type OpenClawTool } from "../../openclaw_plugin/index";

function collectApi(): { api: OpenClawPluginApi; tools: Map<string, OpenClawTool> } {
  const tools = new Map<string, OpenClawTool>();
  const api: OpenClawPluginApi = {
    registerTool(factory, opts) {
      const tool = factory(null);
      tools.set(tool.name, tool);
      if (opts?.names) expect(opts.names).toContain(tool.name);
    },
  };
  return { api, tools };
}

describe("ObsPlugin tool registration", () => {
  let plugin: ObsPlugin;
  let tools: Map<string, OpenClawTool>;

  beforeEach(async () => {
    plugin = new ObsPlugin();
    const collected = collectApi();
    plugin.register(collected.api);
    tools = collected.tools;
    await plugin.initialize({});
  });

  it("registers exactly 6 tools", () => {
    expect([...tools.keys()].sort()).toEqual([
      "obs_add_alert_rule",
      "obs_aggregate_metrics",
      "obs_alert_stats",
      "obs_collect_metrics",
      "obs_evaluate_alerts",
      "obs_export_dashboard",
    ]);
  });

  it("obs_add_alert_rule then obs_evaluate_alerts fires events via execute", async () => {
    const add = tools.get("obs_add_alert_rule")!;
    const evaluate = tools.get("obs_evaluate_alerts")!;
    const addResult = await add.execute("id-1", {
      rule: { id: "r1", metric: "cpu", threshold: 80, comparison: "gt", severity: "warning", cooldownMs: 0 },
    });
    expect(addResult).toMatchObject({ ok: true, ruleId: "r1" });
    const events = (await evaluate.execute("id-2", { metric: "cpu", value: 95 })) as any[];
    expect(events.length).toBe(1);
    expect(events[0]).toMatchObject({ ruleId: "r1", metric: "cpu", value: 95 });
  });

  it("obs_alert_stats reports totals", async () => {
    const add = tools.get("obs_add_alert_rule")!;
    const evaluate = tools.get("obs_evaluate_alerts")!;
    const stats = tools.get("obs_alert_stats")!;
    await add.execute("id-1", {
      rule: { id: "r2", metric: "mem", threshold: 90, comparison: "gte", severity: "critical", cooldownMs: 0 },
    });
    await evaluate.execute("id-2", { metric: "mem", value: 95 });
    const result = (await stats.execute("id-3", {})) as any;
    expect(result.total).toBe(1);
    expect(result.bySeverity.critical).toBe(1);
  });

  it("obs_collect_metrics + obs_aggregate_metrics roundtrip", async () => {
    const collect = tools.get("obs_collect_metrics")!;
    const aggregate = tools.get("obs_aggregate_metrics")!;
    await collect.execute("id-1", { component: "api", metrics: { latency: 10 } });
    await collect.execute("id-2", { component: "api", metrics: { latency: 30 } });
    const result = (await aggregate.execute("id-3", {})) as Record<string, any>;
    expect(result.latency).toEqual({ min: 10, max: 30, avg: 20 });
  });

  it("obs_export_dashboard returns dashboard", async () => {
    const collect = tools.get("obs_collect_metrics")!;
    const exportTool = tools.get("obs_export_dashboard")!;
    await collect.execute("id-1", { component: "api", metrics: { latency: 10 } });
    const result = (await exportTool.execute("id-2", {})) as any;
    expect(result.components).toHaveLength(1);
    expect(result.components[0].component).toBe("api");
  });
});

describe("ObsPlugin tool registration guards", () => {
  it("execute returns error before initialize", async () => {
    const plugin = new ObsPlugin();
    const collected = collectApi();
    plugin.register(collected.api);
    const tool = collected.tools.get("obs_alert_stats")!;
    const result = await tool.execute("id-1", {});
    expect(result).toEqual({ error: "ObsPlugin not initialized" });
  });

  it("register can be called before initialize", () => {
    const plugin = new ObsPlugin();
    const collected = collectApi();
    expect(() => plugin.register(collected.api)).not.toThrow();
  });
});
