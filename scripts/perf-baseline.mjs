#!/usr/bin/env node
/**
 * claw-obs v2.3.0 — Performance Baseline
 *
 * Paths:
 *   1. Plugin cold load  — require(compiled openclaw_plugin/index.js) + new + initialize (10 subprocess samples)
 *   2. Tool calls        — obs_add_alert_rule + obs_evaluate_alerts (200 in-process samples each)
 *
 * Usage: node scripts/perf-baseline.mjs
 * No new npm dependencies (node:child_process / node:perf_hooks / tsc from devDeps).
 */

import { execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PLUGIN_TS = path.join(ROOT, "openclaw_plugin", "index.ts");

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const q = (p) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
  return {
    n: samples.length,
    meanMs: Number(mean.toFixed(3)),
    p95Ms: Number(q(0.95).toFixed(3)),
    p99Ms: Number(q(0.99).toFixed(3)),
    minMs: Number(sorted[0].toFixed(3)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(3)),
  };
}

function runNode(code, cwd = ROOT) {
  return execFileSync(process.execPath, ["-e", `(async () => {\n${code}\n})().catch((e) => { console.error(e); process.exit(1); });`], {
    cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

// Compile openclaw_plugin/index.ts (not in tsconfig include) to a tmp dir.
function compilePlugin() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "perf-plugin-"));
  execFileSync("npx", ["tsc", PLUGIN_TS, "--outDir", out, "--module", "commonjs",
    "--target", "es2022", "--moduleResolution", "node", "--esModuleInterop",
    "--skipLibCheck", "--strict", "false"], { cwd: ROOT, stdio: "ignore" });
  const entry = path.join(out, "openclaw_plugin", "index.js");
  if (!fs.existsSync(entry)) throw new Error(`compiled plugin entry missing: ${entry}`);
  return entry;
}

function measureColdLoad(entry, n = 10) {
  const code = `
    const t0 = performance.now();
    const mod = require(${JSON.stringify(entry)});
    const Plugin = mod.default ?? mod.ObsPlugin;
    if (!Plugin) { console.error("no plugin class found"); process.exit(1); }
    const plugin = new Plugin();
    await plugin.initialize({});
    console.log(Number((performance.now() - t0).toFixed(3)));
  `;
  const samples = [];
  for (let i = 0; i < n; i++) samples.push(Number(runNode(code)));
  return samples;
}

function measureTools(entry) {
  const code = `
    const mod = require(${JSON.stringify(entry)});
    const Plugin = mod.default ?? mod.ObsPlugin;
    const plugin = new Plugin();
    await plugin.initialize({});

    // warmup
    for (let i = 0; i < 20; i++) plugin.addAlertRule({ id: "r" + i, metric: "cpu", threshold: 80, comparison: "gt", severity: "warning", cooldownMs: 0 });

    let samples = [];
    for (let i = 0; i < 200; i++) {
      const t0 = performance.now();
      plugin.addAlertRule({ id: "r" + i, metric: "cpu", threshold: 80, comparison: "gt", severity: "warning", cooldownMs: 0 });
      samples.push(performance.now() - t0);
    }
    const sort1 = [...samples].sort((a, b) => a - b);
    const mean1 = samples.reduce((a, b) => a + b, 0) / samples.length;
    const q1 = (p) => sort1[Math.min(sort1.length - 1, Math.ceil(p * sort1.length) - 1)];
    console.log(JSON.stringify({ n: 200, meanMs: Number(mean1.toFixed(4)), p95Ms: Number(q1(0.95).toFixed(4)), p99Ms: Number(q1(0.99).toFixed(4)) }));

    samples = [];
    for (let i = 0; i < 200; i++) {
      const t0 = performance.now();
      plugin.evaluateAlerts("cpu", 50 + (i % 50));
      samples.push(performance.now() - t0);
    }
    const sort2 = [...samples].sort((a, b) => a - b);
    const mean2 = samples.reduce((a, b) => a + b, 0) / samples.length;
    const q2 = (p) => sort2[Math.min(sort2.length - 1, Math.ceil(p * sort2.length) - 1)];
    console.log(JSON.stringify({ n: 200, meanMs: Number(mean2.toFixed(4)), p95Ms: Number(q2(0.95).toFixed(4)), p99Ms: Number(q2(0.99).toFixed(4)) }));
  `;
  const [addRule, evaluate] = runNode(code).split("\n").filter(Boolean).map(JSON.parse);
  return { obs_add_alert_rule: addRule, obs_evaluate_alerts: evaluate };
}

function main() {
  console.log("=== claw-obs Performance Baseline ===\n");
  console.log(`Environment: ${process.platform} / Node ${process.version}`);
  const entry = compilePlugin();
  console.log("[1/2] Plugin cold load (10 subprocess samples) ...");
  const load = stats(measureColdLoad(entry));
  console.log(`      mean=${load.meanMs}ms p95=${load.p95Ms}ms p99=${load.p99Ms}ms`);
  console.log("[2/2] Tool calls (200 in-process samples each) ...");
  const tools = measureTools(entry);
  for (const [k, v] of Object.entries(tools)) console.log(`      ${k}: mean=${v.meanMs}ms p95=${v.p95Ms}ms p99=${v.p99Ms}ms`);

  const result = {
    generatedAt: new Date().toISOString(),
    environment: { platform: process.platform, arch: process.arch, node: process.version, cpus: os.cpus().length },
    paths: { pluginColdLoad: load, tools },
  };
  fs.rmSync(path.dirname(entry), { recursive: true, force: true });
  console.log("\n=== JSON ===\n" + JSON.stringify(result, null, 2));
  return result;
}

main();
