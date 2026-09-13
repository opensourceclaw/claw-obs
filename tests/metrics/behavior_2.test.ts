/** claw-obs v2.5.0 T1 — behavior metrics: windowing / insufficientData / purity (design §7). */
import { describe, it, expect } from "vitest";
import { computeBehaviorMetrics } from "../../src/metrics/behavior";
import type { ToolCallRecord } from "../../src/metrics/behavior";

const rec = (tool: string, extra: Partial<ToolCallRecord> = {}): ToolCallRecord => ({
  tool, timestamp: 0, ...extra,
});

describe("window aggregation (§3.1)", () => {
  it("groups by substage, windows in first-appearance order, per-window duration", () => {
    const ms = [
      rec("read", { substage: "implementation", timestamp: 1000 }),
      rec("test", { substage: "unit-test", timestamp: 9000 }),
      rec("edit", { substage: "implementation", timestamp: 31000, target: "a.ts" }),
      rec("read", { substage: "unit-test", timestamp: 12000 }),
    ];
    const out = computeBehaviorMetrics(ms);
    expect(out.map((m) => m.substage)).toEqual(["implementation", "unit-test"]);
    expect(out[0].window).toEqual({ start: 1000, end: 31000, durationMs: 30000 });
    expect(out[1].window).toEqual({ start: 9000, end: 12000, durationMs: 3000 });
    expect(out[0].counts.total).toBe(2);
  });

  it("missing substage → 'unknown' window (never guessed, D3)", () => {
    const out = computeBehaviorMetrics([rec("read", { substage: "impl", timestamp: 1 }), rec("grep", { timestamp: 2 })]);
    expect(out.map((m) => m.substage)).toEqual(["impl", "unknown"]);
  });

  it("custom windowKey is honored (host extension seam)", () => {
    const out = computeBehaviorMetrics(
      [rec("read", { timestamp: 1 }), rec("read", { timestamp: 2 })],
      { windowKey: () => "custom" }
    );
    expect(out).toHaveLength(1);
    expect(out[0].substage).toBe("custom");
    expect(out[0].counts.total).toBe(2);
  });
});

describe("insufficientData & partial absence (§3.3 裁决 #5)", () => {
  it("all-unknown window → insufficientData, all metrics undefined", () => {
    const m = computeBehaviorMetrics([rec("mystery"), rec("mystery2", { timestamp: 10 })])[0];
    expect(m.insufficientData).toBe(true);
    expect(m.explorationRatio).toBeUndefined();
    expect(m.repeatEditRatio).toBeUndefined();
    expect(m.verifyCount).toBeUndefined();
    expect(m.verifyDensity).toBeUndefined();
  });

  it("write=0 → repeatEditRatio 0 (no edits is a real measurement, not unknown)", () => {
    const m = computeBehaviorMetrics([rec("read", { timestamp: 1 }), rec("test", { timestamp: 2 })])[0];
    expect(m.insufficientData).toBe(false);
    expect(m.repeatEditRatio).toBe(0);
    expect(m.explorationRatio).toBeCloseTo(0.5, 6);
  });

  it("verify=0 → verifyDensity 0 (real measurement — SNOWBALL lt 0.2 relies on this, ruling #5)", () => {
    const m = computeBehaviorMetrics([rec("read", { timestamp: 1 }), rec("write", { timestamp: 2, target: "a" })])[0];
    expect(m.verifyCount).toBe(0);
    expect(m.verifyDensity).toBe(0);
  });

  it("write without target does not poison repeat-edit (missing target excluded)", () => {
    const m = computeBehaviorMetrics([
      rec("edit", { timestamp: 1 }), // no target
      rec("edit", { timestamp: 2, target: "a.ts" }),
      rec("edit", { timestamp: 3, target: "a.ts" }),
    ])[0];
    // 重复 target 1 个 ÷ write 3 次（round3）
    expect(m.repeatEditRatio).toBe(0.333);
  });
});

describe("purity (§3.4)", () => {
  it("input is never mutated (frozen array safe; order not reordered in place)", () => {
    const records: ToolCallRecord[] = [
      rec("read", { timestamp: 30, substage: "b" }),
      rec("test", { timestamp: 10, substage: "a" }),
    ];
    const snapshot = JSON.stringify(records);
    Object.freeze(records);
    computeBehaviorMetrics(records);
    expect(JSON.stringify(records)).toBe(snapshot);
  });

  it("returns fresh objects each call (no shared mutable references)", () => {
    const records = [rec("read", { timestamp: 1 })];
    const [a, b] = [computeBehaviorMetrics(records), computeBehaviorMetrics(records)];
    expect(a[0]).not.toBe(b[0]);
    expect(a[0].counts).not.toBe(b[0].counts);
  });
});
