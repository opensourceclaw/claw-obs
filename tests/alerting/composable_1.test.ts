/** claw-obs v2.5.0 T3 — composite predicates: AND/OR, missing-metric semantics,
 *  insufficientData silence (design §7 / §4.2). */
import { describe, it, expect, vi } from "vitest";
import { AlertEngine } from "../../src/alerting/engine";
import type { ComposableAlertRule } from "../../src/alerting/engine";
import { detectSnowball } from "../../src/obs/anomaly/behavior";
import type { ToolCallRecord } from "../../src/metrics/behavior";

const rule: ComposableAlertRule = {
  id: "r-and",
  conditions: [
    { metric: "repeatEditRatio", op: "gt", threshold: 0.5 },
    { metric: "verifyDensity", op: "lt", threshold: 0.2 },
  ],
  combinator: "AND",
  severity: "warning",
  cooldownMs: 0,
};

describe("AND/OR semantics (§4.2)", () => {
  it("AND: both conditions met → fires once with full readings snapshot", () => {
    const e = new AlertEngine();
    e.addComposableRule(rule);
    const events = e.evaluateBehavior({ repeatEditRatio: 0.67, verifyDensity: 0.12 });
    expect(events).toHaveLength(1);
    expect(events[0].readings).toEqual({ repeatEditRatio: 0.67, verifyDensity: 0.12 });
  });

  it("AND: one condition unmet → silent", () => {
    const e = new AlertEngine();
    e.addComposableRule(rule);
    expect(e.evaluateBehavior({ repeatEditRatio: 0.9, verifyDensity: 0.9 })).toEqual([]); // verify 高
    expect(e.evaluateBehavior({ repeatEditRatio: 0.1, verifyDensity: 0.1 })).toEqual([]); // repeat 低
  });

  it("OR: first true wins", () => {
    const e = new AlertEngine();
    e.addComposableRule({ ...rule, id: "r-or", combinator: "OR" });
    expect(e.evaluateBehavior({ repeatEditRatio: 0.9, verifyDensity: 0.9 })).toHaveLength(1);
    expect(e.evaluateBehavior({ repeatEditRatio: 0.1, verifyDensity: 0.1 })).toHaveLength(1);
  });

  it("missing metric = condition false (never guessed)", () => {
    const e = new AlertEngine();
    e.addComposableRule(rule);
    expect(e.evaluateBehavior({ repeatEditRatio: 0.9 })).toEqual([]); // verifyDensity 缺失 → false
    expect(e.evaluateBehavior({})).toEqual([]);
  });

  it("non-finite readings (NaN) are treated as missing", () => {
    const e = new AlertEngine();
    e.addComposableRule(rule);
    expect(e.evaluateBehavior({ repeatEditRatio: NaN, verifyDensity: 0.1 })).toEqual([]);
  });
});

describe("insufficientData silence + detectSnowball assembly", () => {
  it("all-unknown windows stay silent — a feature (no evidence, no alert)", () => {
    const spy = vi.fn();
    const e = new AlertEngine();
    e.addComposableRule(rule);
    expect(e.evaluateBehavior({})).toEqual([]);
    void spy;
  });

  it("detectSnowball: thrash-high + verify-low fires (mechanism path, self-built threshold 0.3)", () => {
    // 去重 target 口径下 repeatEditRatio 的数学上界 = 0.5（k 个重复 target
    // 需 ≥2k 次 write ⇒ k/n ≤ 1/2）——默认阈值已按裁决选项 a 定为 0.3（< 上界）；
    // 本用例以自建阈值独立验证机制路径。
    const records: ToolCallRecord[] = [
      { tool: "edit", target: "a.ts", timestamp: 0, substage: "impl" },
      { tool: "edit", target: "a.ts", timestamp: 1000, substage: "impl" },
      { tool: "edit", target: "b.ts", timestamp: 2000, substage: "impl" }, // 重复 1/3 ≈ 0.333 > 0.3
      // 无 verify → density 0 < 0.2（裁决 #5：0 是真实测量）
    ];
    const engine = new AlertEngine();
    engine.addComposableRule({
      id: "snowball-mech", combinator: "AND", severity: "warning", cooldownMs: 0,
      conditions: [
        { metric: "repeatEditRatio", op: "gt", threshold: 0.3 },
        { metric: "verifyDensity", op: "lt", threshold: 0.2 },
      ],
    });
    const fired = detectSnowball(records, engine, { ensureDefaultRule: false });
    expect(fired).toHaveLength(1);
    expect(fired[0].ruleId).toBe("snowball-mech");
    expect(fired[0].metric).toBe("composite:snowball-mech");
    expect(fired[0].readings.repeatEditRatio).toBe(0.333);
    expect(fired[0].readings.verifyDensity).toBe(0);
  });

  it("default SNOWBALL rule (gt 0.3, ruling option a) is reachable: ratio 0.4 fixture fires (anti-dead-rule guard)", () => {
    // 4 write 中 2 个重复 target：a×3 + b×1？去重口径 1/4=0.25；需 2 重复 target：
    // a×2 + b×2 = 4 write 2 重复 → 0.5；a×2 + b×2 + c×1 = 2/5 = 0.4 ✓（> 0.3，< 上界 0.5）
    const records: ToolCallRecord[] = [
      { tool: "edit", target: "a.ts", timestamp: 1_700_000_000_000, substage: "w" },
      { tool: "edit", target: "a.ts", timestamp: 1_700_000_000_001, substage: "w" },
      { tool: "edit", target: "b.ts", timestamp: 1_700_000_000_002, substage: "w" },
      { tool: "edit", target: "b.ts", timestamp: 1_700_000_000_003, substage: "w" },
      { tool: "edit", target: "c.ts", timestamp: 1_700_000_000_004, substage: "w" },
    ];
    const engine = new AlertEngine(); // 默认规则自动注册（gt 0.3，裁决选项 a）
    const fired = detectSnowball(records, engine, { ruleIdSuffix: "w" });
    expect(fired).toHaveLength(1); // 可达性实证：默认规则可触发（防死规则回潮）
    expect(fired[0].readings.repeatEditRatio).toBe(0.4);
    expect(fired[0].readings.verifyDensity).toBe(0); // 无 verify → density 0 < 0.2
  });

  it("detectSnowball: default rule auto-registers idempotently", () => {
    const records: ToolCallRecord[] = [{ tool: "read", timestamp: 0, substage: "w" }];
    const engine = new AlertEngine();
    detectSnowball(records, engine);
    detectSnowball(records, engine);
    expect(engine.hasRule("snowball-early-warning")).toBe(true);
  });
});
