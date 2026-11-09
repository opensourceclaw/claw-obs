#!/usr/bin/env node
/**
 * OpenClaw + claw-obs Fusion Demo (v1.0.0)
 * =========================================
 * Questions answered by this demo:
 *   1. What does OpenClaw gain from claw-obs over native OpenClaw?
 *   2. What synergies does claw-obs form with
 *      claw-mem / claw-ctx / claw-graph / claw-gov / claw-cog / claw-eva?
 *
 * Everything in Part 2 runs on the REAL claw-obs TypeScript runtime
 * (dist/ build, v2.6.0): AlertEngine (threshold + composite AND/OR rules),
 * MetricsAggregator, computeBehaviorMetrics, detectSnowball, detectStall,
 * evaluateBudget, appendProcessEvents.
 *
 * The only authored inputs are the observations a real host supplies (tool-call
 * records, stage windows, usage numbers) — exactly what claw-obs's host data
 * contract defines. All classification, detection, alerting, budgeting and
 * persistence logic is real runtime code.
 *
 * Run:  node demos/openclaw-obs-fusion-demo.cjs
 */
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const { AlertEngine } = require(path.join(ROOT, "dist", "alerting", "engine.js"));
const { MetricsAggregator } = require(path.join(ROOT, "dist", "metrics", "aggregator.js"));
const { computeBehaviorMetrics } = require(path.join(ROOT, "dist", "metrics", "behavior.js"));
const { detectSnowball } = require(path.join(ROOT, "dist", "obs", "anomaly", "behavior.js"));
const { detectStall, stallSuspectedEvent, STALL_DEFAULTS } = require(path.join(ROOT, "dist", "process", "stall.js"));
const { evaluateBudget } = require(path.join(ROOT, "dist", "process", "budget.js"));
const { appendProcessEvents, defaultProcessEventStreamPath } = require(path.join(ROOT, "dist", "process", "event_stream.js"));

const hr = (t) => console.log("\n" + "=" .repeat(62) + "\n" + t + "\n" + "=" .repeat(62));
const sec = (t) => console.log("\n--- " + t + " ---");

hr(`OpenClaw + claw-obs Fusion Demo  (claw-obs v${pkg.version})`);
console.log("Scenario: one agent run going sideways, two stacks watching.");
console.log('Run      : "fix-auth-redirect" starts repeating the same failed fetch,');
console.log("           burns tokens without touching new files, and overruns its window.");

// ---------------------------------------------------------------------------
hr("PART 1 · Native OpenClaw (baseline, no claw-obs)");
// ---------------------------------------------------------------------------
console.log(`
What the native stack can see while the run degrades:
  - whatever scrolls through the console/chat
  - the agent's own narration of its progress

What it CANNOT measure (nothing watches):
  - that the same error signature is repeating (>= 3 times in a window)
  - that tokens keep burning while NO new files get touched
  - that a stage now runs far above its historical p95
  - that edits concentrate on the same targets with almost no verification
  - that the run is about to exceed its declared token/wall-clock budget
  - any of it persisted as queryable, append-only evidence`);

const native = {
  stack: "OpenClaw (native)",
  repeatedErrorDetection: "none (human reads the scrollback)",
  stallDetection: "none",
  behaviorMetrics: "none",
  budgetEnforcement: "none (token count only in provider dashboard)",
  evidenceStream: "none (chat transcript only)",
  pipelineImpact: "n/a (nothing watches)",
};
for (const [k, v] of Object.entries(native)) console.log(`  ${k.padEnd(24)} : ${v}`);

// ---------------------------------------------------------------------------
hr("PART 2 · OpenClaw + claw-obs: detectors on real code");
// ---------------------------------------------------------------------------

sec("Seam A · AlertEngine: threshold rule + cooldown (frozen legacy surface)");
const engine = new AlertEngine();
engine.addRule({ id: "high-errors", metric: "errors", threshold: 10, comparison: "gt", severity: "critical", cooldownMs: 60000 });
const fired1 = engine.evaluate("errors", 42);
console.log(`  evaluate(errors=42)  -> fired=${fired1.length}  message=${fired1[0] ? fired1[0].message : "-"}`);
const fired2 = engine.evaluate("errors", 43);
console.log(`  evaluate(errors=43)  -> fired=${fired2.length} (cooldown ${60000 / 1000}s suppresses the repeat)`);

sec("Seam B · composite rule: AND over a multi-metric snapshot (v2.5.0)");
engine.addComposableRule({
  id: "thrash-combo", severity: "warning", cooldownMs: 0, combinator: "AND",
  conditions: [
    { metric: "repeatEditRatio", op: "gt", threshold: 0.5 },
    { metric: "verifyDensity", op: "lt", threshold: 2 },
  ],
});
const composite = engine.evaluateBehavior({ repeatEditRatio: 0.6, verifyDensity: 1, latencyMs: 5 });
console.log(`  evaluateBehavior -> fired=${composite.length}  ruleId=${composite[0] ? composite[0].ruleId : "-"}  metric=${composite[0] ? composite[0].metric : "-"}`);
if (composite[0]) console.log(`  readings snapshot carried on the event: ${JSON.stringify(composite[0].readings)}`);

sec("Seam C · behavior metrics: what the agent actually did (v2.5.0)");
const t0 = Date.now() - 120000;
const records = [
  // substage "impl": blind-editing quadrant — 5 writes across 2 targets, 0 verify
  { tool: "read", substage: "impl", timestamp: t0 },
  { tool: "edit", target: "auth.ts", substage: "impl", timestamp: t0 + 10000 },
  { tool: "edit", target: "auth.ts", substage: "impl", timestamp: t0 + 20000 },
  { tool: "edit", target: "auth.ts", substage: "impl", timestamp: t0 + 30000 },
  { tool: "write", target: "auth.test.ts", substage: "impl", timestamp: t0 + 40000 },
  { tool: "edit", target: "auth.test.ts", substage: "impl", timestamp: t0 + 50000 },
  { tool: "edit", target: "auth.ts", substage: "impl", timestamp: t0 + 60000 },
  // substage "verify": healthy — real verification happens
  { tool: "read", substage: "verify", timestamp: t0 + 70000 },
  { tool: "test", substage: "verify", timestamp: t0 + 80000 },
  { tool: "typecheck", substage: "verify", timestamp: t0 + 90000 },
];
const behaviors = computeBehaviorMetrics(records);
for (const m of behaviors) {
  if (m.insufficientData) { console.log(`  [${m.substage}] insufficientData=true (never guessed)`); continue; }
  console.log(`  [${m.substage}] read=${m.counts.read} write=${m.counts.write} verify=${m.counts.verify}`);
  console.log(`     explorationRatio=${m.explorationRatio}  repeatEditRatio=${m.repeatEditRatio}  verifyDensity=${m.verifyDensity}/min`);
}

sec("Seam D · snowball early-warning: blind-editing quadrant detected (v2.5.0)");
const snow = detectSnowball(records, engine, { ruleIdSuffix: "impl" });
console.log(`  detectSnowball -> ${snow.length} composite event(s)`);
for (const e of snow) {
  console.log(`    ${e.ruleId} severity=${e.severity} readings=${JSON.stringify(e.readings)}`);
  console.log(`    "ALERTS ARE SIGNALS, NOT GATES" — the detector returned events, the pipeline was never touched`);
}

sec("Seam E · stall detection: three criteria, fail-safe (v2.6.0)");
console.log(`  thresholds (defaults): repeatErrorCount=${STALL_DEFAULTS.repeatErrorCount} noProgressWindows=${STALL_DEFAULTS.noProgressWindows} durationP95Multiplier=${STALL_DEFAULTS.durationP95Multiplier}`);
const now = Date.now();
const windows = [
  { id: "w1", substage: "impl", start: now - 480000, end: now - 360000, errorSignatures: [], filesTouched: ["auth.ts"], tokensUsed: 40000 },
  { id: "w2", substage: "impl", start: now - 360000, end: now - 240000, errorSignatures: ["ECONNRESET:auth-fetch"], filesTouched: [], tokensUsed: 52000 },
  { id: "w3", substage: "impl", start: now - 240000, end: now - 120000, errorSignatures: ["ECONNRESET:auth-fetch"], filesTouched: [], tokensUsed: 61000 },
  { id: "w4", substage: "impl", start: now - 120000, end: now + 280000, errorSignatures: ["ECONNRESET:auth-fetch"], filesTouched: [], tokensUsed: 58000 },
];
const findings = detectStall({ runId: "fix-auth-redirect", windows, stageDurationBaselineMs: { impl: [60000, 62000, 61000, 59000, 60500] } });
console.log(`  detectStall -> ${findings.length} finding(s) across ${windows.length} windows`);
for (const f of findings) {
  console.log(`    [${f.window.id}] criteria=${f.evidence.map((e) => e.criterion).join(" + ")}`);
}
const lastFinding = findings[findings.length - 1];
const stallEvent = lastFinding ? stallSuspectedEvent(lastFinding) : null;
if (stallEvent) console.log(`  stallSuspectedEvent -> ${stallEvent.eventId} (deterministic, dedupe-safe)`);

sec("Seam F · resource budget: report-only, ratios not vibes (v2.6.0)");
const budgetEvent = evaluateBudget(
  "fix-auth-redirect",
  { tokens: 340000, wallClockMs: 2400000, cost: 12.5 },
  { tokens: 200000, wallClockMs: 1800000, cost: 20 },
  now
);
if (budgetEvent) {
  console.log(`  budget-exceeded? yes — ${budgetEvent.exceeded.map((d) => `${d.dimension}: ${d.actual}/${d.limit} (x${d.ratio})`).join("  ")}`);
  console.log(`  cost 12.5/20 stayed under -> NOT reported (no dimension is invented)`);
} else {
  console.log("  no exceedance");
}
const noBudget = evaluateBudget("fix-auth-redirect", { tokens: 999999 }, {}, now);
console.log(`  undeclared limits mean unlimited -> ${noBudget === null ? "null (never fabricated)" : "FAIL"}`);

sec("Seam G · process-event stream: append-only evidence on disk (v2.6.0)");
const streamPath = path.join(os.tmpdir(), "claw-obs-demo", "process-events.jsonl");
const events = [stallEvent, budgetEvent].filter(Boolean);
fs.rmSync(streamPath, { force: true });
const appendRes = appendProcessEvents(streamPath, events);
console.log(`  append -> ${JSON.stringify(appendRes)}`);
const onDisk = fs.existsSync(streamPath) ? fs.readFileSync(streamPath, "utf8").trim().split("\n") : [];
console.log(`  on disk: ${onDisk.length} JSONL line(s) at ${streamPath}`);
if (onDisk[0]) console.log(`  line1 kind=${JSON.parse(onDisk[0]).kind}  line2 kind=${onDisk[1] ? JSON.parse(onDisk[1]).kind : "-"}`);
const badAppend = appendProcessEvents("", events);
console.log(`  collector failure returned, never thrown: ${JSON.stringify(badAppend)}`);

sec("Seam H · metrics aggregation + dashboard export");
const agg = new MetricsAggregator();
agg.collect("planner", { tokens: 1200, latencyMs: 850 });
agg.collect("planner", { tokens: 1800, latencyMs: 950 });
agg.collect("executor", { tokens: 2600, latencyMs: 1400 });
const aggregates = agg.aggregate();
console.log(`  aggregate: ${JSON.stringify(aggregates)}`);
const dash = agg.exportDashboard();
console.log(`  dashboard: components=${dash.components.length} trends=${dash.trends.length} metric(s), version=${dash.version}`);

// ---------------------------------------------------------------------------
hr("PART 3 · Family synergies (each artifact above has an owner)");
// ---------------------------------------------------------------------------
const stat = engine.getStats();
const synergies = [
  ["claw-gov", "stall-suspected + budget-exceeded are exactly the measured evidence gov's audit and L5 self-reflection need; claw-obs stays report-only, so the HALTING decision belongs to gov — detector and governor are cleanly separated.", `proof: ${events.length} event(s) persisted with deterministic ids (${stallEvent ? "stall-suspected:" + stallEvent.runId + ":" + stallEvent.window.id : "-"}, budget ratio x${budgetEvent ? budgetEvent.exceeded[0].ratio : "-"})`],
  ["claw-eva", "eva verdicts/scores are metric samples (obs_collect_metrics on outcomeScore/trajectoryScore); eva's timeout failure category and claw-obs budget wall-clock are two views of the same overrun; eva integrity events can raise obs alerts.", `proof: dashboard aggregates min/max/avg over ${dash.components.length} component samples — evaluation components collect the same way`],
  ["claw-cog", "cog's LoadEstimator and claw-obs stall criteria both fire on the same token-burn pattern, and both are observation-only; cog load readings can feed obs samples so overload becomes a queryable metric with thresholds.", `proof: no-progress evidence over ${findings.length} window(s), tokens ${windows[1].tokensUsed}-${windows[3].tokensUsed} per window with zero files touched`],
  ["claw-graph", "stall windows carry id/substage/durationMs — the same substage structure claw-graph uses for runtime-state nodes; stall evidence is walkable lineage (which window repeated what signature) instead of scrollback archaeology.", `proof: windows ${windows.map((w) => w.id).join(",")} with per-window evidence lists on ${findings.length} finding(s)`],
  ["claw-ctx", "stall and snowball signals are precisely the context the NEXT window needs (\\\"you are repeating the same failed fetch\\\"); dashboard aggregates survive compaction as durable digest entries.", `proof: snowball event readings ${snow[0] ? JSON.stringify(snow[0].readings) : "-"} = compact, injectable context`],
  ["claw-mem", "alert history and behavior metrics become memory content: error-pattern cards get real evidence (signature, windows, ratios), and stats summarize what kind of trouble this agent runs into.", `proof: AlertStats total=${stat.total} bySeverity=${JSON.stringify(stat.bySeverity)} — memory-recordable summary`],
];
for (const [fam, what, proof] of synergies) {
  console.log(`\n  [${fam}]`);
  console.log(`    ${what}`);
  console.log(`    ${proof}`);
}

hr("VERDICT");
console.log(`
  Native OpenClaw: a run degrades and only the scrollback knows.

  OpenClaw + claw-obs: every degradation is measured — repeated errors,
  token-burn-without-progress, p95 breaches, blind-editing quadrants,
  budget overruns — persisted as append-only JSONL evidence, and reported
  without ever blocking the pipeline. Halting stays with claw-gov;
  measurements feed mem/ctx/graph/cog/eva through plain, schema-versioned
  events.
`);
