# OpenClaw + claw-obs Fusion Demo Report

> Demo script: `demos/openclaw-obs-fusion-demo.cjs` · Run: `node demos/openclaw-obs-fusion-demo.cjs`
> Runtime: **real claw-obs v2.6.0 TypeScript build** (`dist/`) — AlertEngine (threshold +
> composite AND/OR rules, cooldown), MetricsAggregator, computeBehaviorMetrics,
> detectSnowball, detectStall (three fail-safe criteria), evaluateBudget,
> appendProcessEvents (append-only JSONL).
>
> The only authored inputs are the observations a real host supplies (tool-call records,
> stage windows, usage numbers) — exactly what claw-obs's host data contract defines.
> All classification, detection, alerting, budgeting and persistence logic is real
> runtime code.

## Scenario

One agent run going sideways, two stacks watching:

```
run "fix-auth-redirect" repeats the same failed fetch (ECONNRESET:auth-fetch),
burns tokens without touching new files, overruns its stage duration,
edits the same targets blindly with almost no verification.
```

## Measured results from the demo run (2026-11-08)

| Step | Real output | Meaning |
|---|---|---|
| Threshold alert | `evaluate(errors=42) → fired=1` "CRITICAL: errors=42 (threshold: gt 10)"; second call → fired=0 | cooldown suppresses repeats |
| Composite rule (v2.5.0) | `evaluateBehavior → fired=1, ruleId=thrash-combo, metric=composite:thrash-combo`, readings snapshot carried on the event | AND over multi-metric readings, full snapshot on the event |
| Behavior metrics | impl: read=1 write=6 verify=0, explorationRatio=0.143, repeatEditRatio=0.333, verifyDensity=0/min · verify: verifyDensity=6/min | blind-editing quadrant vs healthy verification, measured per substage |
| Snowball (v2.5.0) | 1 event: `snowball-early-warning:impl severity=warning` with readings | signals, not gates — pipeline untouched |
| Stall (v2.6.0) | thresholds repeatErrorCount=3, noProgressWindows=3, durationP95Multiplier=2; 1 finding on w4 with **all three criteria**: repeated-error-signature + no-new-files-token-burn + stage-duration-p95 | fail-safe detector fires with per-window evidence |
| Deterministic event | `stall-suspected:fix-auth-redirect:w4` | same run+window always maps to the same id (dedupe-safe) |
| Budget (v2.6.0) | tokens 340000/200000 (**x1.7**), wallClockMs 2400000/1800000 (**x1.333333**); cost 12.5/20 NOT reported; undeclared limit → null | report-only, no dimension invented |
| Event stream (v2.6.0) | append → `{"ok":true,"written":2}`; 2 JSONL lines (stall-suspected, budget-exceeded); empty streamPath → `{"ok":false,"reason":"streamPath is empty"}` | collector failures returned, never thrown |
| Dashboard | aggregates tokens avg 1866.67, latencyMs avg 1066.67; components=3, trends=2 | min/max/avg + trends export |

## 1 · Core advantages vs native OpenClaw

| Dimension | Native OpenClaw | OpenClaw + claw-obs |
|---|---|---|
| Repeated failures | human reads scrollback | sliding-window detection (same signature ≥ N=3) |
| Progress stalls | invisible | token burn with zero new files over M=3 windows |
| Duration anomalies | invisible | stage duration above historical p95 × k (baseline keyed by substage) |
| Edit behavior | invisible | exploration / repeat-edit / verify-density per substage window |
| Budget overrun | provider dashboard only, after the fact | report-only ratios (actual ÷ limit), per dimension |
| Evidence | chat transcript only | append-only JSONL at `.claw-obs/process-events.jsonl`, deterministic event ids |
| Failure behavior | crashes/crashes-adjacent | collector failures returned, never thrown |
| Fabrication | ad-hoc scripts invent numbers | undeclared = unlimited, unmeasured = "cannot judge" |
| Pipeline impact | n/a / SaaS agent overhead | alerts are signals, not gates — observation never blocks |

**One-line verdict:** native OpenClaw has a run degrade and only the scrollback knows;
claw-obs measures every degradation, persists it as schema-versioned evidence, and
reports it without ever blocking the pipeline.

## 2 · Family synergies

```
                  ┌──────────────────────────────────────────────────┐
                  │             claw-obs (observability)             │
                  │ AlertEngine · behavior metrics · snowball        │
                  │ stall detection · budget · process-event stream  │
                  └───────┬─────────┬─────────┬─────────┬───────────┘
        stall/budget      │  findings+readings  │  windows w/      │  verdicts as
        events (report-   │  = compact injectable   substage ids =  │  metric samples;
        only) = measured  │  context for the next   lineage nodes    │  timeout ↔ wall-clock
        evidence          │  window                 (evidence walk)  │  budget = same overrun
                          ▼                         ▼                 ▼
                     claw-gov                  claw-graph        claw-eva
                          ▲                         ▲
        AlertStats + behavior   │                        │
        evidence → error-pattern│  stall/cog overload    │
        cards; dashboard digest │  same token-burn signal│
                          claw-mem                    claw-cog
```

| Family | Signal received from claw-obs | Signal sent back | Demo proof |
|---|---|---|---|
| **claw-gov** | stall-suspected + budget-exceeded = measured evidence for gov audit / L5 self-reflection | the halting decision itself (obs stays report-only by design) | 2 events persisted with deterministic ids; budget ratio x1.7 |
| **claw-ctx** | snowball readings + stall signals = compact context for the next window | context injection choices; digest entries survive compaction | readings `{explorationRatio:0.143, repeatEditRatio:0.333, verifyDensity:0}` |
| **claw-graph** | windows carry id/substage/durationMs + per-window evidence | runtime-state/lineage nodes; stall evidence is walkable | w1-w4 with evidence lists on the w4 finding |
| **claw-eva** | verdict/scores as metric samples; eva timeout ↔ budget wallClock = two views of one overrun | integrity/verdict events can raise obs alerts; timeout attribution | dashboard aggregates over component samples |
| **claw-cog** | same token-burn pattern cog's LoadEstimator flags | cog load readings as obs metric samples → thresholds + queryability | no-progress evidence, tokens 52000-58000/window, zero files |
| **claw-mem** | AlertStats + behavior evidence | error-pattern cards with real evidence (signature, windows, ratios) | `total=2, bySeverity={info:0,warning:1,critical:1}` |

### Why this is synergy and not just integration

- claw-obs does not decide anything — it is the family's **measurement layer with a
  persistence contract** (JSONL, deterministic ids), so gov can govern, graph can link,
  mem can remember, ctx can inject, cog can correlate, and eva can attribute.
- The "signals, not gates" discipline (family R1) means adding claw-obs cannot break
  any existing pipeline — detector and governor are cleanly separated.
- Substage-window vocabulary is shared with claw-graph's runtime-state view and
  claw-rl's verify-density formula (verbatim cross-repo lock), so measurements are
  interoperable by construction.
