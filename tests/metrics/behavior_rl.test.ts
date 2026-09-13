/** claw-obs v2.5.0 T1 — R2 cross-repo lock: verifyDensity verbatim alignment with
 *  claw-rl SignalDeriver (design §1.3 / §6). Same input → same density, same
 *  0.001-minute floor, same unit. Source-comment cross-reference asserted. */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { computeBehaviorMetrics } from "../../src/metrics/behavior";
import type { ToolCallRecord } from "../../src/metrics/behavior";

/** claw-rl 公式手工复刻（SignalDeriver.ts:161-170 原件已读，v2.5.0 设计 §1.3）：
 *  density = count / max(0.001, durationMs / 60000)。 */
function rlDensity(count: number, durationMs: number): number {
  return count / Math.max(0.001, durationMs / 60000);
}

function window(count: number, durationMs: number): ToolCallRecord[] {
  const recs: ToolCallRecord[] = [];
  for (let i = 0; i < count; i++) {
    recs.push({ tool: "test", timestamp: Math.round((durationMs * i) / Math.max(1, count - 1)), substage: "w" });
  }
  return recs;
}

describe("R2: verifyDensity ≡ claw-rl formula", () => {
  it("same input → same density (normal window)", () => {
    const count = 3, durationMs = 120000; // 2 分钟 3 次 → 1.5 次/分钟
    const m = computeBehaviorMetrics(window(count, durationMs))[0];
    expect(m.window.durationMs).toBe(durationMs); // 端点覆盖：窗口时长 == durationMs
    expect(m.verifyDensity).toBe(rlDensity(count, durationMs));
    expect(m.verifyDensity).toBe(1.5);
  });

  it("floor case: durationMs=0 → 0.001-minute lower bound in BOTH formulas (1000 for a single call)", () => {
    const count = 1, durationMs = 0;
    const m = computeBehaviorMetrics(window(count, durationMs))[0];
    expect(m.window.durationMs).toBe(0);
    expect(m.verifyDensity).toBe(rlDensity(count, durationMs));
    expect(m.verifyDensity).toBe(1000); // 1 / 0.001
  });

  it("source cross-reference exists (behavior.ts cites claw-rl SignalDeriver)", () => {
    const src = readFileSync(new URL("../../src/metrics/behavior.ts", import.meta.url), "utf8");
    expect(src).toContain("claw-rl SignalDeriver");
    expect(src).toContain("max(0.001, durationMs / 60000)");
    const rl = readFileSync(new URL("../../../claw-rl/src/reward/SignalDeriver.ts", import.meta.url), "utf8");
    expect(rl).toContain("0.001"); // rl 侧同源下限（互引双证）
  });
});
