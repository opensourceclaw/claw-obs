/** claw-obs v2.5.0 T1 — behavior metrics: classification & known-distribution fixtures (design §7). */
import { describe, it, expect } from "vitest";
import { computeBehaviorMetrics } from "../../src/metrics/behavior";
import type { ToolCallRecord } from "../../src/metrics/behavior";
import { DEFAULT_TOOL_CLASSIFICATION } from "../../src/metrics/constants";

const rec = (tool: string, extra: Partial<ToolCallRecord> = {}): ToolCallRecord => ({
  tool, timestamp: 0, substage: "w", ...extra,
});

describe("classification table (§3.2)", () => {
  it("exact-name hits across all three categories", () => {
    const m = computeBehaviorMetrics([
      rec("read"), rec("grep"), rec("glob"),
      rec("write"), rec("edit"), rec("bash"),
      rec("test"), rec("lint"), rec("tsc"),
    ])[0];
    expect(m.counts).toEqual({ read: 3, write: 3, verify: 3, unknown: 0, total: 9 });
  });

  it("unknown tools land in counts.unknown and stay out of every denominator", () => {
    const m = computeBehaviorMetrics([rec("read"), rec("mystery_tool"), rec("another_unknown")])[0];
    expect(m.counts.unknown).toBe(2);
    expect(m.insufficientData).toBe(false); // read 命中 → classified > 0
    expect(m.explorationRatio).toBe(1); // 1/(1+0+0) — unknown 不进分母（裁决 #1）
    expect(m.verifyCount).toBe(0);
  });

  it("host toolClassification overrides defaults (host wins) and adds new entries", () => {
    const m = computeBehaviorMetrics(
      [rec("read"), rec("deploy"), rec("my_linter")],
      { toolClassification: { read: "write", deploy: "write", my_linter: "verify" } }
    )[0];
    expect(m.counts).toEqual({ read: 0, write: 2, verify: 1, unknown: 0, total: 3 });
  });

  it("case-sensitive exact match: Read ≠ read (no case normalization)", () => {
    const m = computeBehaviorMetrics([rec("Read"), rec("READ")])[0];
    expect(m.counts.unknown).toBe(2);
    expect(m.insufficientData).toBe(true);
  });
});

describe("known-distribution fixture (§3.3 逐值)", () => {
  // 10 calls in a 60s window: 6 read, 2 write (a.ts ×2 + b.ts ×1), 2 verify
  const records: ToolCallRecord[] = [
    rec("read", { timestamp: 0 }),
    rec("grep", { timestamp: 5000 }),
    rec("cat_foo", { timestamp: 6000 }), // unknown
    rec("read", { timestamp: 10000 }),
    rec("edit", { timestamp: 15000, target: "src/a.ts" }),
    rec("edit", { timestamp: 20000, target: "src/a.ts" }), // repeat
    rec("write", { timestamp: 25000, target: "src/b.ts" }),
    rec("read", { timestamp: 30000 }),
    rec("vitest", { timestamp: 45000 }),
    rec("tsc", { timestamp: 60000 }),
  ];

  it("all three metrics at known values (exploration 4/9 / repeatEdit 1/3 / density 2)", () => {
    const m = computeBehaviorMetrics(records)[0];
    expect(m.counts).toEqual({ read: 4, write: 3, verify: 2, unknown: 1, total: 10 });
    expect(m.explorationRatio).toBe(0.444); // round3(4/9) — unknown 不进分母
    expect(m.repeatEditRatio).toBe(0.333); // round3(1/3)：1 个重复 target ÷ 3 次 write
    expect(m.verifyCount).toBe(2);
    expect(m.verifyDensity).toBe(2); // 2 / max(0.001, 60000/60000) = 2 次/分钟
    expect(m.insufficientData).toBe(false);
    expect(m.window).toEqual({ start: 0, end: 60000, durationMs: 60000 });
  });

  it("target normalization: backslash → slash, trim, but case preserved", () => {
    const m = computeBehaviorMetrics([
      rec("edit", { target: " SRC/A.ts " }),
      rec("edit", { target: "src/a.ts" }), // case 不同：独立 target
      rec("edit", { target: "SRC\\A.ts" }), // slash 归一后与首条重复
    ])[0];
    expect(m.repeatEditRatio).toBe(0.333); // SRC/A.ts ×2 重复 ÷ 3 次 write
  });
});
