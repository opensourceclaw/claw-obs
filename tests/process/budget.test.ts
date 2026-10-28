/** claw-obs v2.6.0 — resource budget surface (plan §2). */
import { describe, it, expect } from "vitest";
import { evaluateBudget } from "../../src/process/budget";

const AT = 1_790_000_000_000;

describe("budget evaluator", () => {
  it("no declared budget → null (v2.5.0 byte-equivalent, no fabricated event)", () => {
    expect(evaluateBudget("run-1", { tokens: 999_999 }, undefined, AT)).toBeNull();
    expect(evaluateBudget("run-1", { tokens: 999_999 }, {}, AT)).toBeNull();
    expect(evaluateBudget("run-1", undefined, { tokens: 1 }, AT)).toBeNull();
  });

  it("usage at or below every limit → null (strictly greater-than)", () => {
    expect(evaluateBudget("run-1", { tokens: 100 }, { tokens: 100 }, AT)).toBeNull();
    expect(evaluateBudget("run-1", { tokens: 40, cost: 2 }, { tokens: 100, cost: 5 }, AT)).toBeNull();
  });

  it("exceeded dimension carries actual / limit / ratio", () => {
    const event = evaluateBudget("run-1", { tokens: 150 }, { tokens: 100 }, AT);

    expect(event).not.toBeNull();
    expect(event).toMatchObject({
      schemaVersion: 1,
      kind: "budget-exceeded",
      eventId: "budget-exceeded:run-1:1790000000000:tokens",
      runId: "run-1",
      timestamp: AT,
      exceeded: [{ dimension: "tokens", limit: 100, actual: 150, ratio: 1.5 }],
      usage: { tokens: 150 },
      budget: { tokens: 100 },
    });
  });

  it("reports every exceeded dimension independently", () => {
    const event = evaluateBudget(
      "run-2",
      { tokens: 250, wallClockMs: 61_000, cost: 4 },
      { tokens: 100, wallClockMs: 60_000, cost: 10 },
      AT
    );

    expect(event?.exceeded.map((entry) => entry.dimension)).toEqual(["tokens", "wallClockMs"]);
    expect(event?.exceeded[1]).toMatchObject({ limit: 60_000, actual: 61_000 });
  });

  it("unmeasured / undeclared / invalid dimensions are skipped, not invented", () => {
    const event = evaluateBudget(
      "run-3",
      { tokens: 101, wallClockMs: Number.NaN, cost: 5 },
      { tokens: 100, wallClockMs: 10, cost: 0 },
      AT
    );

    expect(event?.exceeded).toHaveLength(1);
    expect(event?.exceeded[0].dimension).toBe("tokens");
    expect(event?.usage).toEqual({ tokens: 101, cost: 5 });
    expect(event?.budget).toEqual({ tokens: 100, wallClockMs: 10, cost: 0 });
  });

  it("malformed run id / clock / usage returns null (fail-safe)", () => {
    expect(evaluateBudget("", { tokens: 10 }, { tokens: 1 }, AT)).toBeNull();
    expect(evaluateBudget("run", { tokens: 10 }, { tokens: 1 }, Number.NaN)).toBeNull();
    expect(evaluateBudget("run", null, { tokens: 1 }, AT)).toBeNull();
  });

  it("report-only: evaluation has no halting side effect or decision field", () => {
    const event = evaluateBudget("run-4", { tokens: 101 }, { tokens: 100 }, AT);
    expect(event).not.toBeNull();
    expect(Object.keys(event!)).not.toContain("halt");
    expect(Object.keys(event!)).not.toContain("action");
  });
});
