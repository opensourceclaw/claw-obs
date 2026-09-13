/** claw-obs v2.5.0 — snowball early-warning detector (T3 assembly layer,
 *  design §4.3). First resident of src/obs/anomaly/.
 *
 *  Assemble-only: computeBehaviorMetrics → per-window readings (undefined
 *  metrics stripped) → engine.evaluateBehavior. ALERTS ARE SIGNALS, NOT
 *  GATES (family R1): this layer only returns events — it never throws and
 *  never blocks a pipeline.
 *
 *  Dedup across substage windows rides the rule-id naming convention
 *  (ruling #4): hosts instantiate per-substage rule ids like
 *  `${SNOWBALL_RULE_ID}:${substage}` so the engine's rule.id cooldown key
 *  isolates windows naturally — the engine gains no substage field.
 */
import { computeBehaviorMetrics } from "../../metrics/behavior";
import type { BehaviorMetrics, ToolCallRecord } from "../../metrics/behavior";
import { DEFAULT_SNOWBALL_RULE, SNOWBALL_RULE_ID } from "../../metrics/constants";
import { AlertEngine } from "../../alerting/engine";
import type { CompositeAlertEvent } from "../../alerting/engine";

/** Readings whitelist: BehaviorMetrics numeric fields (undefined stripped). */
function readingsOf(m: BehaviorMetrics): Record<string, number> {
  const readings: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    explorationRatio: m.explorationRatio,
    repeatEditRatio: m.repeatEditRatio,
    verifyCount: m.verifyCount,
    verifyDensity: m.verifyDensity,
  })) {
    if (typeof v === "number" && Number.isFinite(v)) readings[k] = v;
  }
  return readings;
}

export interface DetectSnowballOptions {
  /** Ensure the default snowball rule exists on this engine (idempotent; default true). */
  ensureDefaultRule?: boolean;
  /** Rule-id substage suffix — dedup key isolation per window (ruling #4 convention). */
  ruleIdSuffix?: string;
}

/**
 * Detect snowball-early-warning signals per substage window. Pure read path:
 * never throws on metric content, never mutates the engine's rules beyond the
 * one idempotent default-rule registration.
 */
export function detectSnowball(
  records: readonly ToolCallRecord[],
  engine: AlertEngine,
  opts?: DetectSnowballOptions
): CompositeAlertEvent[] {
  if (opts?.ensureDefaultRule !== false) {
    const id = opts?.ruleIdSuffix ? `${SNOWBALL_RULE_ID}:${opts.ruleIdSuffix}` : SNOWBALL_RULE_ID;
    if (!engine.hasRule(id)) {
      engine.addComposableRule({ ...DEFAULT_SNOWBALL_RULE, id, conditions: [...DEFAULT_SNOWBALL_RULE.conditions] });
    }
  }
  const events: CompositeAlertEvent[] = [];
  for (const metrics of computeBehaviorMetrics(records)) {
    if (metrics.insufficientData) continue; // insufficientData windows stay silent (feature, not bug)
    events.push(
      ...engine.evaluateBehavior(readingsOf(metrics), {
        substage: metrics.substage,
        now: metrics.window.end,
      })
    );
  }
  return events;
}
