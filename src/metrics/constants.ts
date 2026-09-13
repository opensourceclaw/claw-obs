/** claw-obs v2.5.0 — behavior metrics & composite alerting constants hub.
 *
 * SWE-Milestone §5.6 mechanism citation (arXiv 2603.13428 v4, Fig 12-16) —
 * mechanism only, no borrowed numbers: values marked 待校准 are paper-derived
 * starting points to be calibrated against this repo's real distributions.
 */

import type { ComposableAlertRule } from "../alerting/engine";
import type { ToolCategory } from "./behavior";

export type { ToolCategory };

// ── Tool classification (T1, design §3.2) ────────────────────────────────

/**
 * Default tool-name → category table. Exact-name matching only (no prefix /
 * no regex — misclassification hurts metric semantics more than a miss);
 * host-specific names are covered by `opts.toolClassification` (merge,
 * host entries win). Ecosystem-common names as the starting point (R1:
 * no host tool-set dependency was available to inherit).
 */
export const DEFAULT_TOOL_CLASSIFICATION: Readonly<Record<string, ToolCategory>> = {
  // read / search
  read: "read", cat: "read", grep: "read", glob: "read", search: "read",
  ls: "read", list: "read", webfetch: "read", browser: "read", fetch: "read",
  // write / execute
  write: "write", edit: "write", apply_patch: "write", bash: "write",
  exec: "write", command: "write", notebook_edit: "write", spawn: "write",
  // verify (SWE-Milestone §5.6 verify behavior surface)
  test: "verify", vitest: "verify", pytest: "verify", lint: "verify",
  typecheck: "verify", tsc: "verify", check: "verify", review: "verify",
};

/** Unknown-tool bucket key (records matching no classification entry). */
export const UNKNOWN_CATEGORY = "unknown";
/** Window bucket key for records without a substage (never guessed — D3). */
export const UNKNOWN_WINDOW = "unknown";

// ── Composite alerting (T3, design §4.3) ─────────────────────────────────

/** 论文经验值，待本仓校准（SWE-Milestone Fig 16 盲改象限，机制引用不引数字）。
 *  数学上界 = 0.5（去重 target 口径：每个重复 target 消耗 ≥2 次 write ⇒ k/n ≤ 1/2），
 *  阈值必须 < 0.5 否则规则永不可达（v2.5.0 code-review 裁决选项 a：0.5 → 0.3）。 */
export const SNOWBALL_REPEAT_EDIT_THRESHOLD = 0.3;
/** 次/分钟；rl VERIFY_BONUS_TARGET_DENSITY(1.0) 的一半以下（低阈告警，方向一致）。待校准。 */
export const SNOWBALL_VERIFY_DENSITY_THRESHOLD = 0.2;
export const SNOWBALL_RULE_ID = "snowball-early-warning";
/** 5 分钟去重窗，待校准。 */
export const SNOWBALL_COOLDOWN_MS = 300_000;

/** Default composite rule (design §4.3): thrash-high AND verify-low — the
 *  SWE-Milestone blind-editing quadrant. Alerts are signals, not gates. */
export const DEFAULT_SNOWBALL_RULE: Readonly<ComposableAlertRule> = {
  id: SNOWBALL_RULE_ID,
  conditions: [
    { metric: "repeatEditRatio", op: "gt", threshold: SNOWBALL_REPEAT_EDIT_THRESHOLD },
    { metric: "verifyDensity", op: "lt", threshold: SNOWBALL_VERIFY_DENSITY_THRESHOLD },
  ],
  combinator: "AND",
  severity: "warning",
  cooldownMs: SNOWBALL_COOLDOWN_MS,
};
