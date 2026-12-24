/**
 * claw-obs — openclaw tool registration tests (B-OBS-1)
 */
import { describe, it, expect, beforeEach } from "vitest";
import { registerTools, __resetForTests } from "../../openclaw_plugin/index";

type ToolLike = {
  name: string;
  execute: (id: string, params: Record<string, unknown>) => Promise<unknown>;
};

function collectTools(): {
  api: { registerTool(tool: ToolLike): void };
  tools: Map<string, ToolLike>;
} {
  const tools = new Map<string, ToolLike>();
  const api = { registerTool(tool: ToolLike) { tools.set(tool.name, tool); } };
  return { api, tools };
}

describe("claw-obs tool registration (modern registerTools)", () => {
  beforeEach(() => {
    __resetForTests();
  });

  /** Register and unwrap the MCP envelope (asserting it on every call). */
  function reg() {
    const { api, tools: raw } = collectTools();
    registerTools(api as never);
    const tools = new Map<string, ToolLike>();
    for (const [name, tool] of raw) {
      tools.set(name, {
        ...tool,
        execute: async (id, params) => {
          const envelope = (await tool.execute(id, params)) as {
            content?: Array<{ type?: string; text?: string }>;
          };
          expect(Array.isArray(envelope.content), `${name}.content must be an array`).toBe(true);
          expect(envelope.content![0]?.type).toBe("text");
          return JSON.parse(envelope.content![0]!.text!);
        },
      });
    }
    return tools;
  }

  /** Raw registered tools, for the envelope-shape contract test. */
  function regRaw() {
    const { api, tools } = collectTools();
    registerTools(api as never);
    return tools;
  }

  it("registers exactly 11 tools (6 core + 5 WI-10 additions)", () => {
    const tools = reg();
    expect([...tools.keys()].sort()).toEqual([
      "obs_add_alert_rule",
      "obs_aggregate_metrics",
      "obs_alert_stats",
      "obs_behavior_metrics",
      "obs_collect_metrics",
      "obs_detect_snowball",
      "obs_detect_stall",
      "obs_evaluate_alerts",
      "obs_evaluate_budget",
      "obs_export_dashboard",
      "obs_process_events",
    ]);
  });

  it("obs_add_alert_rule then obs_evaluate_alerts fires events via execute", async () => {
    const tools = reg();
    const add = tools.get("obs_add_alert_rule")!;
    const evaluate = tools.get("obs_evaluate_alerts")!;
    const addResult = await add.execute("id-1", {
      rule: { id: "r1", metric: "cpu", threshold: 80, comparison: "gt", severity: "warning", cooldownMs: 0 },
    });
    expect(addResult).toMatchObject({ ok: true, ruleId: "r1" });
    const events = (await evaluate.execute("id-2", { metric: "cpu", value: 95 })) as { ruleId: string; metric: string; value: number }[];
    expect(events.length).toBe(1);
    expect(events[0]).toMatchObject({ ruleId: "r1", metric: "cpu", value: 95 });
  });

  it("obs_alert_stats reports totals", async () => {
    const tools = reg();
    const add = tools.get("obs_add_alert_rule")!;
    const evaluate = tools.get("obs_evaluate_alerts")!;
    const stats = tools.get("obs_alert_stats")!;
    await add.execute("id-1", {
      rule: { id: "r2", metric: "mem", threshold: 90, comparison: "gte", severity: "critical", cooldownMs: 0 },
    });
    await evaluate.execute("id-2", { metric: "mem", value: 95 });
    const result = (await stats.execute("id-3", {})) as { total: number; bySeverity: Record<string, number> };
    expect(result.total).toBe(1);
    expect(result.bySeverity.critical).toBe(1);
  });

  it("obs_collect_metrics + obs_aggregate_metrics roundtrip", async () => {
    const tools = reg();
    const collect = tools.get("obs_collect_metrics")!;
    const aggregate = tools.get("obs_aggregate_metrics")!;
    await collect.execute("id-1", { component: "api", metrics: { latency: 10 } });
    await collect.execute("id-2", { component: "api", metrics: { latency: 30 } });
    const result = (await aggregate.execute("id-3", {})) as Record<string, { min: number; max: number; avg: number }>;
    expect(result.latency).toEqual({ min: 10, max: 30, avg: 20 });
  });

  it("obs_export_dashboard returns dashboard", async () => {
    const tools = reg();
    const collect = tools.get("obs_collect_metrics")!;
    const exportTool = tools.get("obs_export_dashboard")!;
    await collect.execute("id-1", { component: "api", metrics: { latency: 10 } });
    const result = (await exportTool.execute("id-2", {})) as { components: { component: string }[] };
    expect(result.components).toHaveLength(1);
    expect(result.components[0].component).toBe("api");
  });

  it("every execute returns MCP content blocks (host marshalling contract)", async () => {
    const tools = regRaw();
    const calls: Array<[string, Record<string, unknown>]> = [
      ["obs_add_alert_rule", { rule: { id: "shape", metric: "m", threshold: 1, comparison: "gt", severity: "warning", cooldownMs: 0 } }],
      ["obs_evaluate_alerts", { metric: "m", value: 2 }],
      ["obs_alert_stats", {}],
      ["obs_collect_metrics", { component: "shape", metrics: { x: 1 } }],
      ["obs_aggregate_metrics", {}],
      ["obs_export_dashboard", {}],
      ["obs_detect_stall", { input: { runId: "shape-run", windows: [] } }],
      ["obs_evaluate_budget", { runId: "shape-run", usage: {}, budget: {}, at: 1 }],
      ["obs_process_events", { projectRoot: "/nonexistent-shape-root" }],
      ["obs_behavior_metrics", { records: [] }],
      ["obs_detect_snowball", { records: [] }],
    ];
    for (const [name, params] of calls) {
      const envelope = (await tools.get(name)!.execute("shape", params)) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      expect(Array.isArray(envelope.content), `${name}.content`).toBe(true);
      expect(envelope.content![0].type).toBe("text");
      expect(() => JSON.parse(envelope.content![0].text!)).not.toThrow();
    }
  });
});
