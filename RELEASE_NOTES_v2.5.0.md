# claw-obs v2.5.0 Release Notes — Behavior Metrics and Composite Alerting

**Release Date:** 2026-09-14
**Type:** Minor (feature) release

---

## Overview

v2.5.0 turns claw-obs from a metric collector into a **process-behavior observer**. It adds a
small, pure derivation of *how work was done* — how widely an agent explored before committing,
how often it re-edited the same target, how much it verified — and a way to alert on
**combinations** of those readings rather than on single thresholds.

The motivation is mechanical, not statistical: long-horizon agents that explore widely, edit
repeatedly without converging, or skip verification tend to produce work that looks finished and
is not. Recording the shape of the process makes that visible before the outcome is. The
attribution vocabulary comes from SWE-Milestone (arXiv 2603.13428 v4), which documents how
failure lessons recur across milestones when process evidence is never captured; claw-obs maps
that idea onto its own metric surface rather than adopting the paper's figures, and no numbers
from it are asserted here.

## What's New

- **Behavior metrics (`computeBehaviorMetrics`)** — a pure function over tool-call records,
  grouped into substage windows (records without a substage fall into an explicit `unknown`
  bucket rather than being dropped). It derives three readings:
  - **exploration ratio** — distinct read-side targets relative to write-side activity, computed
    with the `unknown` bucket excluded from the denominator so ambiguous records cannot dilute it;
  - **repeat-edit ratio** — re-edits of the *same* target, deduplicated by normalized target
    (whitespace trimmed, backslashes normalized, case preserved) over write activity;
  - **verify density** — verification calls per minute, computed with the same formula and floor
    as claw-rl so the two repos read alike (locked by a cross-repo reference test).
  The function mutates nothing, does no IO, and never imports the alerting layer — observation
  stays one-directional.
- **Honest absence semantics** — a zero verify density is a *measurement*, not missing data; zero
  writes yield a zero repeat-edit ratio; a window made entirely of `unknown` records reports
  `insufficientData` with undefined readings instead of a fabricated zero.
- **Tool classification** — a small exact-name table maps tools to read / write / verify classes.
  Exact names only (no prefixes, no regexes), and a host-supplied map wins over the default.
- **Composite alerting** — `addComposableRule` and `evaluateBehavior` add rules built from
  *several* conditions combined with AND / OR, emitting a composite event that mirrors the first
  condition's metric and threshold and carries the full readings snapshot plus a message that
  states every condition. Missing or NaN readings make a condition false — the engine does not
  guess. Cooldown state is shared with the existing single-condition path, so a rule fires once
  regardless of which form declared it, and `reset` clears both.
- **SNOWBALL assembly and a dead-rule fix** — `detectSnowball` registers its default rule
  idempotently, drops undefined readings, and uses the window end as "now". Implementation
  surfaced a **mathematically dead rule**: under the deduplicated repeat-edit definition each
  repeated target consumes at least two writes, so the ratio cannot exceed one half — the original
  threshold of 0.5 was unreachable. The rule was ruled to keep the deduplicated definition and
  move the threshold below its ceiling, and a **reachability guard test** now fails if a future
  change makes the default rule unreachable again. Per-substage tracking uses rule-id naming
  rather than new engine fields. Detection returns events; it never throws and never blocks — the
  signal is not a gate.
- **Plugin surface** — two additive tools, `obs_behavior_metrics` and `obs_detect_snowball`
  (eight total), with fully declared schemas. The six existing tools are untouched.
- **Contract** — `docs/contracts/behavior-metrics-contract.md` records the host-supplied readings
  contract, the reading whitelist and its absence semantics, the two alternative definitions that
  were considered for the exploration and repeat-edit readings, and where the composite
  interpretation belongs (the host).

## Honest Boundaries

The thresholds shipped with this release — including the corrected SNOWBALL threshold — are
**engineering defaults pending calibration**, chosen to be reachable and conservative rather than
tuned against a corpus. No calibrated or pseudo-calibrated figures are presented. The composite
reading is deliberately not interpreted here: claw-obs reports the combination, the host decides
what it means.

## Compatibility

Additive. `addRule` and `evaluate` keep their signatures and behaviour byte-for-byte (the existing
alerting suite passes unmodified), the metrics aggregator is untouched, and the six pre-existing
plugin tools are unchanged. The new behaviour is reachable only through the new entry points.

## Tests

Full suite 67 passing across 15 files at release time, including the new behavior-metric,
composite-alerting, cross-repo reference, compatibility and reachability-guard tests, plus a
version-consistency test that asserts the manifest, plugin manifest and lockfile agree and was
verified to fail under a deliberate perturbation.

---
