/** claw-obs v2.6.0 — progress-stall detection (plan §1, pure core).
 *
 * Sliding-window detector over host-supplied window observations, three
 * criteria (any one → `stall-suspected`):
 *   1. the same error signature appears ≥ N times in the trailing window;
 *   2. no new files touched while tokens keep burning for ≥ M windows;
 *   3. one stage runs longer than its historical p95 × k.
 *
 * Fail-safe by contract: missing or malformed data disables the affected
 * criterion — this module would rather miss a stall than report a false one.
 * A malformed window (missing id, non-finite bounds, end < start) is a
 * continuity breakpoint: silently dropping it would turn "one window is
 * untrustworthy" into "continuous no progress", so criterion 2 stays silent
 * for the whole series once any breakpoint is present (Edith F1).
 * PURE: no I/O, no wall clock, no randomness, input never mutated. Event
 * persistence lives in src/process/event_stream.ts (collector layering, same
 * discipline as devclaw risk_tier / risk_tier_collect).
 *
 * "stall-suspected" is an observation, never a kill switch — halting is the
 * caller's decision.
 */

export type StallCriterion =
  | "repeated-error-signature"
  | "no-new-files-token-burn"
  | "stage-duration-p95";

/** One host-reported window (a stage / substage slice of a run). */
export interface StallWindow {
  readonly id: string;
  readonly substage: string;
  /** ms epoch. */
  readonly start: number;
  /** ms epoch. */
  readonly end: number;
  /** Error signatures observed in this window; missing → criterion 1 unavailable. */
  readonly errorSignatures?: readonly string[];
  /** Distinct files touched in this window; missing → criterion 2 unavailable. */
  readonly filesTouched?: readonly string[];
  /** Tokens consumed in this window; missing → criterion 2 unavailable. */
  readonly tokensUsed?: number;
}

export interface StallThresholds {
  /** N — identical-signature occurrence threshold. */
  readonly repeatErrorCount: number;
  /** Trailing windows scanned for repeated signatures. */
  readonly errorLookbackWindows: number;
  /** M — consecutive token-burning windows with no new file touched. */
  readonly noProgressWindows: number;
  /** k — p95 multiplier for the stage-duration criterion. */
  readonly durationP95Multiplier: number;
  /** Minimum historical samples before p95 is trusted. */
  readonly minBaselineSamples: number;
}

/**
 * Conservative defaults, pending calibration against real distributions.
 * N = 3 is the plan default; M / k / lookback / sample floor are local
 * starting points (false negatives preferred over false positives).
 */
export const STALL_DEFAULTS: Readonly<StallThresholds> = {
  repeatErrorCount: 3,
  errorLookbackWindows: 5,
  noProgressWindows: 3,
  durationP95Multiplier: 2,
  minBaselineSamples: 5,
};

export interface RepeatedErrorEvidence {
  readonly criterion: "repeated-error-signature";
  readonly fromWindowId: string;
  readonly toWindowId: string;
  readonly windowCount: number;
  readonly signature: string;
  readonly occurrences: number;
  readonly threshold: number;
}

export interface NoProgressEvidence {
  readonly criterion: "no-new-files-token-burn";
  readonly fromWindowId: string;
  readonly toWindowId: string;
  readonly windowCount: number;
  readonly tokensUsed: number;
  readonly newFiles: number;
}

export interface DurationEvidence {
  readonly criterion: "stage-duration-p95";
  readonly fromWindowId: string;
  readonly toWindowId: string;
  readonly windowCount: number;
  readonly substage: string;
  readonly durationMs: number;
  readonly p95Ms: number;
  readonly thresholdMs: number;
  readonly multiplier: number;
  readonly baselineSamples: number;
}

export type StallEvidence = RepeatedErrorEvidence | NoProgressEvidence | DurationEvidence;

export interface StallWindowRef {
  readonly id: string;
  readonly substage: string;
  readonly start: number;
  readonly end: number;
  readonly durationMs: number;
}

export interface StallFinding {
  readonly runId: string;
  readonly window: StallWindowRef;
  readonly evidence: readonly StallEvidence[];
}

export interface StallInput {
  readonly runId: string;
  readonly windows: readonly StallWindow[];
  /** Historical stage durations (ms) per substage — source of the p95 baseline. */
  readonly stageDurationBaselineMs?: Readonly<Record<string, readonly number[]>>;
}

export interface StallOptions {
  readonly thresholds?: Partial<StallThresholds>;
}

export interface StallSuspectedEvent {
  readonly schemaVersion: 1;
  readonly kind: "stall-suspected";
  readonly eventId: string;
  readonly runId: string;
  /** ms epoch — the triggering window's end (deterministic, no wall clock). */
  readonly timestamp: number;
  readonly window: StallWindowRef;
  readonly evidence: readonly StallEvidence[];
}

interface NormalizedWindow extends StallWindowRef {
  readonly errorSignatures: readonly string[] | undefined;
  readonly filesTouched: readonly string[] | undefined;
  readonly tokensUsed: number | undefined;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

function readStringArray(value: unknown): readonly string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter(isNonEmptyString);
}

interface NormalizedWindowSet {
  readonly windows: NormalizedWindow[];
  /** Malformed windows are breakpoints — never silently traded for "no progress". */
  readonly invalidWindows: number;
}

function normalizeWindows(windows: readonly StallWindow[]): NormalizedWindowSet {
  const normalized: NormalizedWindow[] = [];
  let invalidWindows = 0;
  for (const raw of windows) {
    if (raw === null || typeof raw !== "object") {
      invalidWindows++;
      continue;
    }
    if (!isNonEmptyString(raw.id)) {
      invalidWindows++;
      continue;
    }
    if (!isFiniteNumber(raw.start) || !isFiniteNumber(raw.end) || raw.end < raw.start) {
      invalidWindows++;
      continue;
    }
    normalized.push({
      id: raw.id,
      substage: typeof raw.substage === "string" ? raw.substage : "",
      start: raw.start,
      end: raw.end,
      durationMs: raw.end - raw.start,
      errorSignatures: readStringArray(raw.errorSignatures),
      filesTouched: readStringArray(raw.filesTouched),
      tokensUsed: isFiniteNumber(raw.tokensUsed) && raw.tokensUsed >= 0 ? raw.tokensUsed : undefined,
    });
  }
  return {
    windows: normalized.sort((a, b) => a.start - b.start || a.end - b.end),
    invalidWindows,
  };
}

function resolveThresholds(overrides?: Partial<StallThresholds>): StallThresholds {
  const merged = { ...STALL_DEFAULTS, ...(overrides ?? {}) };
  const positiveInt = (value: number, fallback: number): number =>
    isFiniteNumber(value) && value >= 1 ? Math.floor(value) : fallback;
  const positive = (value: number, fallback: number): number =>
    isFiniteNumber(value) && value > 0 ? value : fallback;
  return {
    repeatErrorCount: positiveInt(merged.repeatErrorCount, STALL_DEFAULTS.repeatErrorCount),
    errorLookbackWindows: positiveInt(merged.errorLookbackWindows, STALL_DEFAULTS.errorLookbackWindows),
    noProgressWindows: positiveInt(merged.noProgressWindows, STALL_DEFAULTS.noProgressWindows),
    durationP95Multiplier: positive(merged.durationP95Multiplier, STALL_DEFAULTS.durationP95Multiplier),
    minBaselineSamples: positiveInt(merged.minBaselineSamples, STALL_DEFAULTS.minBaselineSamples),
  };
}

/** Nearest-rank percentile (no interpolation): rank = ceil(p × n). */
export function percentile(samples: readonly number[], p: number): number | undefined {
  if (!isFiniteNumber(p) || p <= 0 || p > 1) return undefined;
  const clean = samples.filter((value) => isFiniteNumber(value) && value >= 0).sort((a, b) => a - b);
  if (clean.length === 0) return undefined;
  const rank = Math.max(1, Math.min(clean.length, Math.ceil(p * clean.length)));
  return clean[rank - 1];
}

function repeatedErrorEvidence(
  windows: readonly NormalizedWindow[],
  index: number,
  thresholds: StallThresholds
): StallEvidence[] {
  const from = Math.max(0, index - thresholds.errorLookbackWindows + 1);
  const block = windows.slice(from, index + 1);
  // Missing signature data anywhere in the block disables the criterion.
  if (block.some((window) => window.errorSignatures === undefined)) return [];

  const counts = new Map<string, number>();
  for (const window of block) {
    for (const signature of window.errorSignatures ?? []) {
      counts.set(signature, (counts.get(signature) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, occurrences]) => occurrences >= thresholds.repeatErrorCount)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([signature, occurrences]) => ({
      criterion: "repeated-error-signature" as const,
      fromWindowId: block[0].id,
      toWindowId: windows[index].id,
      windowCount: block.length,
      signature,
      occurrences,
      threshold: thresholds.repeatErrorCount,
    }));
}

function noProgressEvidence(
  windows: readonly NormalizedWindow[],
  index: number,
  thresholds: StallThresholds,
  continuityBroken: boolean
): StallEvidence[] {
  // A dropped window could have carried progress or consumed tokens; without
  // it the trailing block is not a continuous observation (Edith F1).
  if (continuityBroken) return [];
  if (index + 1 < thresholds.noProgressWindows) return [];
  const from = index - thresholds.noProgressWindows + 1;
  const block = windows.slice(from, index + 1);
  // "New" is relative to all priors — incomplete history disables the criterion.
  if (windows.slice(0, index + 1).some((window) => window.filesTouched === undefined)) return [];
  if (
    block.some(
      (window) => window.tokensUsed === undefined || window.tokensUsed <= 0
    )
  ) {
    return [];
  }

  const priorFiles = new Set<string>();
  for (const window of windows.slice(0, from)) {
    for (const file of window.filesTouched ?? []) priorFiles.add(file);
  }
  const blockFiles = new Set<string>();
  for (const window of block) {
    for (const file of window.filesTouched ?? []) blockFiles.add(file);
  }
  const newFiles = [...blockFiles].filter((file) => !priorFiles.has(file)).length;
  if (newFiles !== 0) return [];

  return [
    {
      criterion: "no-new-files-token-burn",
      fromWindowId: block[0].id,
      toWindowId: windows[index].id,
      windowCount: block.length,
      tokensUsed: block.reduce((sum, window) => sum + (window.tokensUsed ?? 0), 0),
      newFiles,
    },
  ];
}

function durationEvidence(
  current: NormalizedWindow,
  baseline: Readonly<Record<string, readonly number[]>> | undefined,
  thresholds: StallThresholds
): StallEvidence[] {
  if (!isNonEmptyString(current.substage) || baseline === undefined) return [];
  const samples = baseline[current.substage];
  if (!Array.isArray(samples)) return [];
  const clean = samples.filter((value) => isFiniteNumber(value) && value >= 0);
  if (clean.length < thresholds.minBaselineSamples) return [];

  const p95 = percentile(clean, 0.95);
  if (p95 === undefined || p95 <= 0) return [];
  const thresholdMs = p95 * thresholds.durationP95Multiplier;
  if (current.durationMs <= thresholdMs) return [];

  return [
    {
      criterion: "stage-duration-p95",
      fromWindowId: current.id,
      toWindowId: current.id,
      windowCount: 1,
      substage: current.substage,
      durationMs: current.durationMs,
      p95Ms: round3(p95),
      thresholdMs: round3(thresholdMs),
      multiplier: thresholds.durationP95Multiplier,
      baselineSamples: clean.length,
    },
  ];
}

/**
 * Detect stall suspicion per evaluation window (the window at the end of each
 * trailing block). Input order is irrelevant — a sorted copy is used. Returns
 * findings in window order; one finding per triggering window, each carrying
 * every criterion that fired. Empty / malformed input returns [] (fail-safe).
 */
export function detectStall(
  input: StallInput | null | undefined,
  opts?: StallOptions
): StallFinding[] {
  if (input === null || input === undefined || !isNonEmptyString(input.runId)) return [];
  if (!Array.isArray(input.windows)) return [];

  const { windows, invalidWindows } = normalizeWindows(input.windows);
  if (windows.length === 0) return [];
  const thresholds = resolveThresholds(opts?.thresholds);
  const continuityBroken = invalidWindows > 0;
  const findings: StallFinding[] = [];

  for (let index = 0; index < windows.length; index++) {
    const evidence: StallEvidence[] = [
      ...repeatedErrorEvidence(windows, index, thresholds),
      ...noProgressEvidence(windows, index, thresholds, continuityBroken),
      ...durationEvidence(windows[index], input.stageDurationBaselineMs, thresholds),
    ];
    if (evidence.length === 0) continue;
    const window = windows[index];
    findings.push({
      runId: input.runId,
      window: {
        id: window.id,
        substage: window.substage,
        start: window.start,
        end: window.end,
        durationMs: window.durationMs,
      },
      evidence,
    });
  }
  return findings;
}

/** Deterministic event id — same run + window always maps to the same id (dedupe-safe). */
export function stallSuspectedEvent(finding: StallFinding): StallSuspectedEvent {
  return {
    schemaVersion: 1,
    kind: "stall-suspected",
    eventId: `stall-suspected:${finding.runId}:${finding.window.id}`,
    runId: finding.runId,
    timestamp: finding.window.end,
    window: finding.window,
    evidence: finding.evidence,
  };
}
