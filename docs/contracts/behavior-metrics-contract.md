# Behavior Metrics Supply Contract (v2.5.0)

**Status**: Proposed (v2.5.0 deliverable, design §3.1 / §7)
**Scope**: how a host (openclaw / pi agent) supplies tool-call records to
`computeBehaviorMetrics`, and how the derived readings reach
`AlertEngine.evaluateBehavior`. Observation only — **alerts are signals, not
gates**; nothing here feeds decisions without an explicit consumer ruling.

## 1. Input contract — `ToolCallRecord`

| Field | Type | Required | Semantics |
|-------|------|----------|-----------|
| `tool` | string | yes | Host tool name, **verbatim** (no case normalization; exact match against the classification table, misses → `counts.unknown`) |
| `target` | string | no | Edit target (file path / resource id) for write-class records; missing → excluded from repeat-edit |
| `substage` | string | no | Window key; missing → `"unknown"` window (never guessed) |
| `timestamp` | number | yes | ms epoch; window duration = `max − min` within the group |

Buffering guidance: hosts buffer records per substage window and call
`computeBehaviorMetrics(records)` at window end (same convention as
claw-rl's `TaskOutcome.metadata` — type defines the skeleton, host supplies
by agreement). `BehaviorOptions.toolClassification` merges over
`DEFAULT_TOOL_CLASSIFICATION` (host entries win; add/override only).

## 2. Metric readings → composite rules

Whitelist of numeric reading keys (undefined metrics are stripped; a missing
reading makes that rule condition FALSE — an `insufficientData` window stays
silent **by design**):

| Key | Unit / range | Missing semantics |
|-----|--------------|-------------------|
| `explorationRatio` | 0..1 | `undefined` on insufficientData |
| `repeatEditRatio` | 0..**0.5 inclusive** (see §4 defect note) | `undefined` on insufficientData |
| `verifyCount` | count | `undefined` on insufficientData |
| `verifyDensity` | calls/minute (rl-verbatim, floor 0.001 min) | `undefined` on insufficientData; **0 is a real measurement** |

Substage-scoped dedup for composite rules uses the **rule-id naming
convention** (`<ruleId>:<substage>`) — the engine keeps no substage field
(ruling #4).

## 3. Alternative calibers (recorded per design rulings #1/#2, revisit at calibration)

1. **explorationRatio denominator**: shipped = read+write+verify (unknown
   excluded — coverage gaps are not behavior). Alternative: include unknown in
   the denominator (`read ÷ total`) when a host's coverage is known-stable and
   the "silent unknown mass" itself matters.
2. **repeatEditRatio numerator**: shipped = count of targets edited ≥2 times
   (plan-literal, deduplicated). Alternative: repeat **intensity**
   `Σ(n_t − 1) ÷ |write|` — sensitive to how often a target is re-edited, not
   just whether. See §4: the shipped caliber caps the ratio at 0.5, which
   interacts badly with the default snowball threshold.

## 4. Design defect found during implementation — **RULED (2026-09-13, option a)**

**`DEFAULT_SNOWBALL_RULE` was unreachable under ruling #2's caliber**: with
`repeatEditRatio = (#targets edited ≥2) ÷ (#write calls)`, each repeated
target consumes ≥2 write calls, so the ratio is **mathematically ≤ 0.5** —
the original default condition `repeatEditRatio > 0.5` could never fire
(empirically locked by a test). Options considered:

- (a) keep the dedup caliber, lower `SNOWBALL_REPEAT_EDIT_THRESHOLD` (e.g. 0.3, 待校准);
- (b) switch the metric to the intensity caliber `Σ(n_t−1)/n` (uncapped), keep 0.5;
- (c) both metrics side by side with distinct names.

**Ruling: option (a)** — the dedup caliber stays (plan-literal, simplest
audit semantics) and `SNOWBALL_REPEAT_EDIT_THRESHOLD` ships as **0.3**
(待校准), with the mathematical-bound note (`threshold must be < 0.5`)
written into the constant's doc. A reachability guard test (ratio 0.4
fixture → default rule fires) prevents dead-rule regression.

## 5. Cross-repo direction notes (R2/R3)

- **claw-rl `verifyDensity`**: verbatim-aligned formula/unit/floor
  (`SignalDeriver.ts`, floor `max(0.001, dur/60000)`). obs emits the
  measurement only; the reward semantics (`verifyBonus`, target 1.0/min)
  live in rl. Direction is consistent: LOW verify density is a bad signal in
  both repos.
- **claw-graph**: obs metrics are plain measurements (ratios/densities), no
  score-inversion surface; if graph adopts them (v0.13+), consumers read
  values directly.
- **claw-eva `contractRiskScore`**: quality score (higher = better). obs
  readings are un-inverted measurements — any组合 (e.g. low `verifyDensity`
  → suspected quality risk) is the HOST's interpretation; do not feed obs
  readings into eva consumers as scores without an explicit mapping ruling.
