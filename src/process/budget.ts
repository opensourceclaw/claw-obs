/** claw-obs v2.6.0 — per-run resource budget surface (plan §2, pure core).
 *
 * Declares token / wall-clock / cost limits per run and reports which
 * dimensions are exceeded, with actual ÷ limit ratios. Every field is
 * optional: an undeclared limit means "no limit" and an unmeasured usage
 * means "cannot judge" — neither is ever fabricated as a number.
 *
 * REPORT-ONLY: this module never halts, aborts or throttles anything. The
 * halting decision belongs to the caller (pipeline engine / host).
 * PURE: no I/O, no wall clock — the caller supplies `at`.
 */

export type ResourceDimension = "tokens" | "wallClockMs" | "cost";

/** Host-defined limits; cost is in the host's own unit (no conversion here). */
export interface ResourceBudget {
  readonly tokens?: number;
  readonly wallClockMs?: number;
  readonly cost?: number;
}

/** Observed consumption for the same run. */
export interface ResourceUsage {
  readonly tokens?: number;
  readonly wallClockMs?: number;
  readonly cost?: number;
}

export interface BudgetExceededDimension {
  readonly dimension: ResourceDimension;
  readonly limit: number;
  readonly actual: number;
  /** actual ÷ limit (> 1 by construction). */
  readonly ratio: number;
}

export interface BudgetExceededEvent {
  readonly schemaVersion: 1;
  readonly kind: "budget-exceeded";
  readonly eventId: string;
  readonly runId: string;
  /** ms epoch — supplied by the caller (no wall clock in this module). */
  readonly timestamp: number;
  readonly exceeded: readonly BudgetExceededDimension[];
  readonly usage: ResourceUsage;
  readonly budget: ResourceBudget;
}

const DIMENSIONS: readonly ResourceDimension[] = ["tokens", "wallClockMs", "cost"];

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

const round6 = (value: number): number => Math.round(value * 1_000_000) / 1_000_000;

function snapshot(
  source: ResourceBudget | ResourceUsage
): { tokens?: number; wallClockMs?: number; cost?: number } {
  const out: { tokens?: number; wallClockMs?: number; cost?: number } = {};
  if (isFiniteNumber(source.tokens)) out.tokens = source.tokens;
  if (isFiniteNumber(source.wallClockMs)) out.wallClockMs = source.wallClockMs;
  if (isFiniteNumber(source.cost)) out.cost = source.cost;
  return out;
}

/**
 * Evaluate a run's usage against its declared budget. Returns null when no
 * limit is declared, when nothing is exceeded, or when inputs are malformed —
 * never an event with invented numbers (fail-safe). Non-positive / non-finite
 * limits are treated as "not declared"; missing / invalid usage dimensions are
 * treated as "not measurable".
 */
export function evaluateBudget(
  runId: string,
  usage: ResourceUsage | null | undefined,
  budget: ResourceBudget | null | undefined,
  at: number
): BudgetExceededEvent | null {
  if (!isNonEmptyString(runId) || !isFiniteNumber(at)) return null;
  if (usage === null || usage === undefined || budget === null || budget === undefined) return null;

  const exceeded: BudgetExceededDimension[] = [];
  for (const dimension of DIMENSIONS) {
    const limit = budget[dimension];
    const actual = usage[dimension];
    if (!isFiniteNumber(limit) || limit <= 0) continue;
    if (!isFiniteNumber(actual) || actual < 0) continue;
    if (actual <= limit) continue;
    exceeded.push({ dimension, limit, actual, ratio: round6(actual / limit) });
  }
  if (exceeded.length === 0) return null;

  return {
    schemaVersion: 1,
    kind: "budget-exceeded",
    eventId: `budget-exceeded:${runId}:${at}:${exceeded.map((entry) => entry.dimension).join("+")}`,
    runId,
    timestamp: at,
    exceeded,
    usage: snapshot(usage),
    budget: snapshot(budget),
  };
}
