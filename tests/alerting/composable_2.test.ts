/** claw-obs v2.5.0 T3 — cooldown reuse, event shape, default snowball rule
 *  constants (design §7 / §4.2 / §4.3). */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { AlertEngine } from "../../src/alerting/engine";
import {
  DEFAULT_SNOWBALL_RULE,
  SNOWBALL_REPEAT_EDIT_THRESHOLD,
  SNOWBALL_RULE_ID,
  SNOWBALL_VERIFY_DENSITY_THRESHOLD,
} from "../../src/metrics/constants";

const base = { now: 1_000_000 };

describe("cooldown dedup (reuses lastFired, key = rule.id)", () => {
  const mk = () => {
    const e = new AlertEngine();
    e.addComposableRule({
      id: "c1",
      conditions: [{ metric: "m", op: "gt", threshold: 0 }],
      combinator: "AND",
      severity: "warning",
      cooldownMs: 60_000,
    });
    return e;
  };

  it("same rule id within cooldown suppressed (composite path)", () => {
    const e = mk();
    expect(e.evaluateBehavior({ m: 5 }, base)).toHaveLength(1);
    expect(e.evaluateBehavior({ m: 6 }, { now: base.now + 1000 })).toEqual([]);
  });

  it("after the window elapses it fires again (now injectable)", () => {
    const e = mk();
    expect(e.evaluateBehavior({ m: 5 }, base)).toHaveLength(1);
    expect(e.evaluateBehavior({ m: 6 }, { now: base.now + 61_000 })).toHaveLength(1);
    expect(e.getStats().total).toBe(2);
  });

  it("legacy evaluate() and composite path share the same dedup state (unified mechanism)", () => {
    const e = mk();
    expect(e.evaluate("m", 5)).toHaveLength(1); // legacy single-metric fires
    expect(e.evaluateBehavior({ m: 6 }, { now: base.now + 1000 })).toEqual([]); // composite suppressed by same key
    void base;
  });
});

describe("CompositeAlertEvent shape (§4.2)", () => {
  it("metric = composite:<ruleId>; value/threshold mirror first condition; message lists all conditions", () => {
    const e = new AlertEngine();
    e.addComposableRule({
      id: "shape-1",
      conditions: [
        { metric: "repeatEditRatio", op: "gt", threshold: 0.5 },
        { metric: "verifyDensity", op: "lt", threshold: 0.2 },
      ],
      combinator: "AND",
      severity: "critical",
      cooldownMs: 0,
    });
    const [ev] = e.evaluateBehavior({ repeatEditRatio: 0.67, verifyDensity: 0.12 }, { substage: "impl" });
    expect(ev.metric).toBe("composite:shape-1");
    expect(ev.value).toBe(0.67); // first condition reading
    expect(ev.threshold).toBe(0.5);
    expect(ev.severity).toBe("critical");
    expect(ev.readings).toEqual({ repeatEditRatio: 0.67, verifyDensity: 0.12 });
    expect(ev.message).toContain("repeatEditRatio=0.67");
    expect(ev.message).toContain("verifyDensity=0.12");
    expect(ev.message).toContain("AND");
    expect(ev.message).toContain("substage: impl");
    // AlertEvent field compatibility: id/ruleId/timestamp present
    expect(ev.id).toMatch(/^alert-/);
    expect(ev.ruleId).toBe("shape-1");
    expect(typeof ev.timestamp).toBe("string");
  });
});

describe("default snowball rule constants (§4.3, 待校准标注源码锁)", () => {
  it("constants exported with design values", () => {
    expect(SNOWBALL_RULE_ID).toBe("snowball-early-warning");
    expect(SNOWBALL_REPEAT_EDIT_THRESHOLD).toBe(0.3);
    expect(SNOWBALL_VERIFY_DENSITY_THRESHOLD).toBe(0.2);
    expect(DEFAULT_SNOWBALL_RULE.conditions).toEqual([
      { metric: "repeatEditRatio", op: "gt", threshold: 0.3 },
      { metric: "verifyDensity", op: "lt", threshold: 0.2 },
    ]);
    expect(DEFAULT_SNOWBALL_RULE.combinator).toBe("AND");
    expect(DEFAULT_SNOWBALL_RULE.severity).toBe("warning");
    expect(DEFAULT_SNOWBALL_RULE.cooldownMs).toBe(300_000);
  });

  it("待校准 annotation exists in constants source (paper-derived, not final)", () => {
    const src = readFileSync(new URL("../../src/metrics/constants.ts", import.meta.url), "utf8");
    expect(src).toContain("待校准");
    expect(src).toContain("机制引用不引数字");
  });
});
