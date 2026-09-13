/** claw-obs v2.5.0 T3 — legacy surface zero-break: AlertRule/addRule/evaluate
 *  byte-identical behavior (design §7 / §4.1 special-case unification, ruling #3).
 *  Shapes mirror tests/alerting/alert_1.test.ts + the two pi_plugin call sites
 *  (:50 addRule literal, :65 evaluate). */
import { describe, it, expect } from "vitest";
import { AlertEngine } from "../../src/alerting/engine";
import type { AlertRule } from "../../src/alerting/engine";

describe("legacy addRule/evaluate replay (alert_1 shapes)", () => {
  it("breach triggers with legacy literal rule", () => {
    const e = new AlertEngine();
    e.addRule({ id: "r1", metric: "latency", threshold: 100, comparison: "gt", severity: "warning", cooldownMs: 0 });
    const events = e.evaluate("latency", 150);
    expect(events.length).toBe(1);
    // 事件字段与 v2.2 形态逐字段同型（metric/value/threshold 原值）
    expect(events[0]).toMatchObject({ ruleId: "r1", metric: "latency", value: 150, threshold: 100, severity: "warning" });
    expect(events[0].metric).not.toContain("composite:");
  });

  it("below threshold silent", () => {
    const e = new AlertEngine();
    e.addRule({ id: "r1", metric: "cpu", threshold: 90, comparison: "gt", severity: "critical", cooldownMs: 0 });
    expect(e.evaluate("cpu", 50)).toEqual([]);
  });

  it("dedup during cooldown identical to v2.2", () => {
    const e = new AlertEngine();
    e.addRule({ id: "r1", metric: "cpu", threshold: 80, comparison: "gt", severity: "critical", cooldownMs: 60000 });
    e.evaluate("cpu", 90);
    expect(e.evaluate("cpu", 99)).toEqual([]);
  });

  it("all four comparison operators still work through the unified path", () => {
    for (const [op, val] of [
      ["gt", 11], ["lt", 9], ["gte", 10], ["lte", 10],
    ] as const) {
      const e = new AlertEngine();
      e.addRule({ id: "op", metric: "x", threshold: 10, comparison: op, severity: "info", cooldownMs: 0 });
      expect(e.evaluate("x", val).length).toBe(1);
    }
  });
});

describe("pi_plugin call-site shapes (:50/:65)", () => {
  it("obs_add_alert_rule literal passthrough + obs_evaluate_alerts single-metric call keep working", () => {
    const e = new AlertEngine();
    const rule = { id: "tool-rule", metric: "err_rate", threshold: 0.1, comparison: "gte", severity: "critical", cooldownMs: 0 };
    e.addRule(rule as never); // pi_plugin :50 形态（rule 字面量透传）
    const events = e.evaluate("err_rate", 0.2); // :65 形态
    expect(events).toHaveLength(1);
    expect(events[0].ruleId).toBe("tool-rule");
  });

  it("mixed legacy + composite rules coexist without cross-firing", () => {
    const e = new AlertEngine();
    e.addRule({ id: "single", metric: "cpu", threshold: 90, comparison: "gt", severity: "info", cooldownMs: 0 });
    e.addComposableRule({
      id: "comp",
      conditions: [{ metric: "cpu", op: "gt", threshold: 90 }, { metric: "mem", op: "gt", threshold: 80 }],
      combinator: "AND",
      severity: "warning",
      cooldownMs: 0,
    });
    // 单指标读数：仅 legacy 触发（composite 因 mem 缺失条件 false）
    const single = e.evaluate("cpu", 95);
    expect(single).toHaveLength(1);
    expect(single[0].ruleId).toBe("single");
    // 完整读数：设计 §4.2 字面——复合评估遍历「composable ∪ 归一后单指标规则」，
    // 故 legacy single 也经 evaluateBehavior 触发（统一表示的自然结果）
    const both = e.evaluateBehavior({ cpu: 96, mem: 99 });
    expect(both.map((ev) => ev.ruleId).sort()).toEqual(["comp", "single"]);
    const comp = both.find((ev) => ev.ruleId === "comp")!;
    expect(comp.metric).toBe("composite:comp");
  });

  it("reset clears both rule kinds", () => {
    const e = new AlertEngine();
    e.addRule({ id: "a", metric: "m", threshold: 0, comparison: "gt", severity: "info", cooldownMs: 0 });
    e.addComposableRule({ id: "b", conditions: [{ metric: "m", op: "gt", threshold: 0 }], combinator: "OR", severity: "info", cooldownMs: 0 });
    e.reset();
    expect(e.evaluateBehavior({ m: 100 })).toEqual([]);
    expect(e.getStats().total).toBe(0);
  });
});
