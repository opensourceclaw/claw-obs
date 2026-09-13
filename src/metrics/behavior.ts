import { DEFAULT_TOOL_CLASSIFICATION, UNKNOWN_CATEGORY, UNKNOWN_WINDOW } from "./constants";

/** claw-obs v2.5.0 — process behavior metrics (T1, design §3).
 *
 * SWE-Milestone §5.6 "measurable process behavior" as obs's first derived
 * intelligence: exploration / repeat-edit / verify-density per substage
 * window. PURE observation — zero decision influence, zero state, zero IO:
 * this module imports nothing from alerting/ (one-way dependency, grep-safe)
 * and never mutates its input. Composite alerting is the consumer's explicit
 * assembly (src/obs/anomaly/behavior.ts).
 *
 * verifyDensity is verbatim-aligned with claw-rl SignalDeriver.verifyDensity
 * (R2 cross-repo lock): count / max(0.001, durationMs / 60000), same floor,
 * same unit (per minute). obs emits the measurement only — the reward
 * semantics (verifyBonus) live in rl.
 *
 * Host data contract: type defines the skeleton, the host supplies by
 * convention (same discipline as claw-rl TaskOutcome.metadata). Full contract
 * document: docs/contracts/behavior-metrics-contract.md (T2).
 */

// ── Types (design §2 — final) ────────────────────────────────────────────

export type ToolCategory = "read" | "write" | "verify";

export interface ToolCallRecord {
  /** Host tool name, verbatim (no case normalization — exact table match + unknown bucket). */
  tool: string;
  /** Edit target (write-class metrics): file path or resource id; missing → not part of repeat-edit. */
  target?: string;
  /** Substage window id; missing → "unknown" window (never guessed — D3). */
  substage?: string;
  /** ms epoch. */
  timestamp: number;
}

export interface BehaviorMetrics {
  substage: string;
  window: { start: number; end: number; durationMs: number };
  counts: { read: number; write: number; verify: number; unknown: number; total: number };
  /** read ÷ (read + write + verify) — denominator excludes unknown (ruling #1:
   *  classifier coverage gaps are not behavioral conclusions). */
  explorationRatio: number | undefined;
  /** Count of targets edited ≥2 times ÷ total write-class calls (ruling #2:
   *  literal plan wording — deduplicated targets, not repeat intensity). */
  repeatEditRatio: number | undefined;
  verifyCount: number | undefined;
  /** verifyCount / max(0.001, durationMs / 60000) — verbatim claw-rl SignalDeriver
   *  formula (R2). 0 is a real measurement (no verify actions), not missing data. */
  verifyDensity: number | undefined;
  /** true = empty window or all-unknown classification: all three metrics undefined (never guessed). */
  insufficientData: boolean;
}

export interface BehaviorOptions {
  /** Merge over the default classification table (host entries win; add/override only). */
  toolClassification?: Record<string, ToolCategory>;
  /** Window grouping key; default: record.substage ?? "unknown". */
  windowKey?: (r: ToolCallRecord) => string;
}

// ── Computation ──────────────────────────────────────────────────────────

const round3 = (x: number): number => Math.round(x * 1000) / 1000;

/**
 * Pure function: group records into substage windows and derive the three
 * behavior metrics per window. Input is never mutated (sorting operates on a
 * copy); windows are returned in first-appearance order of their key.
 */
export function computeBehaviorMetrics(
  records: readonly ToolCallRecord[],
  opts?: BehaviorOptions
): BehaviorMetrics[] {
  // classification table: default + host override (host wins)
  const table: Record<string, ToolCategory> = {
    ...DEFAULT_TOOL_CLASSIFICATION,
    ...(opts?.toolClassification ?? {}),
  };
  const windowKeyOf = opts?.windowKey ?? ((r: ToolCallRecord) => r.substage ?? UNKNOWN_WINDOW);

  // group (stable, first-appearance window order; records keep their input order)
  const groups = new Map<string, ToolCallRecord[]>();
  for (const r of records) {
    const key = windowKeyOf(r);
    const bucket = groups.get(key);
    if (bucket) bucket.push(r);
    else groups.set(key, [r]);
  }

  const out: BehaviorMetrics[] = [];
  for (const [substage, recs] of groups) {
    const counts = { read: 0, write: 0, verify: 0, unknown: 0, total: recs.length };
    const writeTargets: Array<string | undefined> = [];
    for (const r of recs) {
      const cat = table[r.tool] ?? UNKNOWN_CATEGORY;
      if (cat === "read") counts.read++;
      else if (cat === "write") {
        counts.write++;
        writeTargets.push(r.target);
      } else if (cat === "verify") counts.verify++;
      else counts.unknown++;
    }

    const timestamps = recs.map((r) => r.timestamp);
    const start = Math.min(...timestamps);
    const end = Math.max(...timestamps);
    const durationMs = end - start;

    const classified = counts.read + counts.write + counts.verify;
    if (recs.length === 0 || classified === 0) {
      // insufficient data: zero records or all-unknown — metrics stay undefined (never guessed)
      out.push({
        substage,
        window: { start, end, durationMs },
        counts,
        explorationRatio: undefined,
        repeatEditRatio: undefined,
        verifyCount: undefined,
        verifyDensity: undefined,
        insufficientData: true,
      });
      continue;
    }

    // explorationRatio: denominator excludes unknown (ruling #1)
    const explorationRatio = round3(counts.read / classified);

    // repeatEditRatio: deduplicated targets edited ≥2 times ÷ write-class calls (ruling #2)
    let repeatEditRatio: number | undefined = 0;
    if (counts.write > 0) {
      const seen = new Map<string, number>();
      for (const t of writeTargets) {
        if (t === undefined || t === null || t === "") continue;
        const norm = t.trim().replace(/\\/g, "/");
        seen.set(norm, (seen.get(norm) ?? 0) + 1);
      }
      let repeated = 0;
      for (const n of seen.values()) if (n >= 2) repeated++;
      repeatEditRatio = round3(repeated / counts.write);
    }

    // verifyDensity: verbatim claw-rl formula (R2); verify=0 is a real measurement (ruling #5)
    const verifyCount = counts.verify;
    const minutes = Math.max(0.001, durationMs / 60000);
    const verifyDensity = round3(verifyCount / minutes);

    out.push({
      substage,
      window: { start, end, durationMs },
      counts,
      explorationRatio,
      repeatEditRatio,
      verifyCount,
      verifyDensity,
      insufficientData: false,
    });
  }
  return out;
}
