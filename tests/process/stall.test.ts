/** claw-obs v2.6.0 — stall detector tri-state + fail-safe (plan §1). */
import { describe, it, expect, beforeEach } from "vitest";
import { detectStall, percentile, stallSuspectedEvent } from "../../src/process/stall";
import type { StallWindow } from "../../src/process/stall";

let seq = 0;
beforeEach(() => {
  seq = 0;
});
const win = (over: Partial<StallWindow> = {}): StallWindow => {
  seq += 1;
  const start = over.start ?? (seq - 1) * 1000;
  return {
    id: `w${seq}`,
    substage: "implementation",
    start,
    end: start + 1000,
    errorSignatures: [],
    filesTouched: [`file-${seq}.ts`],
    tokensUsed: 100,
    ...over,
  };
};

describe("stall detector — three states (acceptance)", () => {
  it("looping identical error signature → stall-suspected with evidence", () => {
    const windows = [
      win({ errorSignatures: ["E_BUILD_42"] }),
      win({ errorSignatures: ["E_BUILD_42"] }),
      win({ errorSignatures: ["E_BUILD_42"] }),
    ];
    const findings = detectStall({ runId: "run-loop", windows });

    expect(findings).toHaveLength(1);
    expect(findings[0].window.id).toBe("w3");
    expect(findings[0].evidence).toHaveLength(1);
    expect(findings[0].evidence[0]).toMatchObject({
      criterion: "repeated-error-signature",
      signature: "E_BUILD_42",
      occurrences: 3,
      threshold: 3,
      windowCount: 3,
    });
  });

  it("zero new files + sustained token burn → stall-suspected", () => {
    const windows = [
      win({ filesTouched: [], tokensUsed: 500 }),
      win({ filesTouched: [], tokensUsed: 500 }),
      win({ filesTouched: [], tokensUsed: 500 }),
      win({ filesTouched: [], tokensUsed: 500 }),
    ];
    const findings = detectStall({ runId: "run-idle", windows });

    expect(findings.length).toBeGreaterThanOrEqual(1);
    expect(findings[0].evidence[0]).toMatchObject({
      criterion: "no-new-files-token-burn",
      windowCount: 3,
      tokensUsed: 1500,
      newFiles: 0,
    });
  });

  it("normal long task → no finding (false positives are the priority to avoid)", () => {
    const windows = [0, 1, 2, 3, 4].map((i) =>
      win({
        start: i * 1000,
        end: i * 1000 + 5000,
        errorSignatures: [`E_TRANSIENT_${i}`],
        filesTouched: [`src/new-${i}.ts`],
        tokensUsed: 1000,
      })
    );
    const findings = detectStall({
      runId: "run-healthy",
      windows,
      stageDurationBaselineMs: { implementation: [6000, 6200, 6100, 6300, 6400] },
    });

    expect(findings).toEqual([]);
  });
});

describe("stall detector — stage duration vs historical p95", () => {
  it("duration above p95 × k fires the third criterion", () => {
    const findings = detectStall({
      runId: "run-slow",
      windows: [win({ start: 0, end: 3000 })],
      stageDurationBaselineMs: { implementation: [1000, 1100, 900, 1050, 1200] },
    });

    expect(findings).toHaveLength(1);
    expect(findings[0].evidence[0]).toMatchObject({
      criterion: "stage-duration-p95",
      durationMs: 3000,
      p95Ms: 1200,
      thresholdMs: 2400,
      multiplier: 2,
      baselineSamples: 5,
    });
  });

  it("insufficient baseline (< min samples) never fires", () => {
    const findings = detectStall({
      runId: "run-cold-start",
      windows: [win({ start: 0, end: 999_999 })],
      stageDurationBaselineMs: { implementation: [1000, 1100, 900, 1050] },
    });
    expect(findings).toEqual([]);
  });

  it("nearest-rank percentile: rank = ceil(p × n), no interpolation", () => {
    expect(percentile([1000, 1100, 900, 1050, 1200], 0.95)).toBe(1200);
    expect(percentile([], 0.95)).toBeUndefined();
    expect(percentile([1, 2], 0)).toBeUndefined();
  });
});

describe("stall detector — fail-safe", () => {
  it("missing signature / file / token data disables the affected criterion", () => {
    const windows = [
      win({ errorSignatures: undefined, filesTouched: undefined, tokensUsed: undefined }),
      win({ errorSignatures: undefined, filesTouched: undefined, tokensUsed: undefined }),
      win({ errorSignatures: undefined, filesTouched: undefined, tokensUsed: undefined }),
    ];
    expect(detectStall({ runId: "run-no-data", windows })).toEqual([]);
  });

  it("tokens <= 0 or non-finite cannot establish a burn", () => {
    const windows = [
      win({ filesTouched: [], tokensUsed: 0 }),
      win({ filesTouched: [], tokensUsed: Number.NaN }),
      win({ filesTouched: [], tokensUsed: -5 }),
    ];
    expect(detectStall({ runId: "run-zero", windows })).toEqual([]);
  });

  it("empty / malformed input returns [] and never throws", () => {
    expect(detectStall(null)).toEqual([]);
    expect(detectStall(undefined)).toEqual([]);
    expect(detectStall({ runId: "", windows: [] })).toEqual([]);
    expect(detectStall({ runId: "r", windows: "nope" as never })).toEqual([]);
    expect(
      detectStall({
        runId: "r",
        windows: [
          { id: "bad-1", substage: "s", start: Number.NaN, end: 1 },
          { id: "", substage: "s", start: 0, end: 1 },
          { id: "bad-2", substage: "s", start: 10, end: 5 },
        ],
      })
    ).toEqual([]);
  });

  it("thresholds are configurable (N=2) and input order does not matter", () => {
    const early = win({ start: 0, end: 1000, errorSignatures: ["E_X"] });
    const late = win({ start: 1000, end: 2000, errorSignatures: ["E_X"] });
    const findings = detectStall(
      { runId: "run-cfg", windows: [late, early] },
      { thresholds: { repeatErrorCount: 2 } }
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].window.id).toBe(late.id);
    expect(findings[0].window.start).toBe(1000);
  });
});

describe("stall detector — malformed window is a continuity breakpoint (Edith F1)", () => {
  const badEnd = { id: "BAD", substage: "implementation", start: 20, end: 10 };

  it("probe B: malformed window between healthy windows → criterion 2 stays silent", () => {
    const windows = [
      win({ id: "w1", start: 0, end: 10, filesTouched: ["x.ts"], tokensUsed: 500 }),
      badEnd,
      win({ id: "w2", start: 20, end: 30, filesTouched: [], tokensUsed: 500 }),
      win({ id: "w3", start: 30, end: 40, filesTouched: [], tokensUsed: 500 }),
      win({ id: "w4", start: 40, end: 50, filesTouched: [], tokensUsed: 500 }),
    ];
    expect(detectStall({ runId: "run-breakpoint", windows })).toEqual([]);
  });

  it.each([
    ["missing id", { substage: "implementation", start: 10, end: 20 }],
    ["end < start", badEnd],
    ["non-object", "junk"],
  ])("breakpoint variant (%s) suppresses no-progress evidence", (_label, malformed) => {
    const windows = [
      win({ id: "w1", start: 0, end: 10, filesTouched: ["x.ts"], tokensUsed: 500 }),
      malformed as never,
      win({ id: "w2", start: 20, end: 30, filesTouched: [], tokensUsed: 500 }),
      win({ id: "w3", start: 30, end: 40, filesTouched: [], tokensUsed: 500 }),
      win({ id: "w4", start: 40, end: 50, filesTouched: [], tokensUsed: 500 }),
    ];
    const eligibility = detectStall({ runId: "run-variant", windows }).flatMap((finding) =>
      finding.evidence.map((entry) => entry.criterion)
    );
    expect(eligibility).not.toContain("no-new-files-token-burn");
  });

  it("criteria 1 and 3 keep their existing detection with a malformed window present", () => {
    const repeated = detectStall({
      runId: "run-break-a",
      windows: [
        win({ id: "e1", start: 0, end: 10, errorSignatures: ["E"] }),
        badEnd,
        win({ id: "e2", start: 20, end: 30, errorSignatures: ["E"] }),
        win({ id: "e3", start: 30, end: 40, errorSignatures: ["E"] }),
      ],
    });
    expect(repeated.flatMap((finding) => finding.evidence.map((entry) => entry.criterion))).toContain(
      "repeated-error-signature"
    );

    const slow = detectStall({
      runId: "run-break-c",
      windows: [badEnd, win({ id: "slow", start: 0, end: 3000 })],
      stageDurationBaselineMs: { implementation: [1000, 1100, 900, 1050, 1200] },
    });
    expect(slow.flatMap((finding) => finding.evidence.map((entry) => entry.criterion))).toContain(
      "stage-duration-p95"
    );
  });
});

describe("stall event — additive schema", () => {
  it("deterministic event id, schemaVersion 1, timestamp = window end", () => {
    const finding = detectStall({
      runId: "run-event",
      windows: [
        win({ errorSignatures: ["E"] }),
        win({ errorSignatures: ["E"] }),
        win({ errorSignatures: ["E"], start: 2000, end: 3333 }),
      ],
    })[0];
    const event = stallSuspectedEvent(finding);

    expect(event.kind).toBe("stall-suspected");
    expect(event.schemaVersion).toBe(1);
    expect(event.eventId).toBe("stall-suspected:run-event:w3");
    expect(event.timestamp).toBe(3333);
    expect(stallSuspectedEvent(finding)).toEqual(event);
  });
});
