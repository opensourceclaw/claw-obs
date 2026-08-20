# claw-obs Performance Baseline

> Generated: 2026-08-20 · macOS Darwin 20.6.0 · Node v22.23.1
> Run: `node scripts/perf-baseline.mjs`

## Paths measured

1. **Plugin cold load** — require(compiled `openclaw_plugin/index.js`) + `new ObsPlugin()` + `initialize()` (10 subprocess samples)
2. **Tool calls** — in-process, 200 samples each (warmup 20)

## Numbers

| Path | n | mean (ms) | p95 (ms) | p99 (ms) | min (ms) | max (ms) |
|------|---|-----------|----------|----------|----------|----------|
| pluginColdLoad | 10 | 3.808 | 5.789 | 5.789 | 3.056 | 5.789 |
| obs_add_alert_rule | 200 | 0.077 | 0.004 | 0.008 | — | — |
| obs_evaluate_alerts | 200 | 1.448 | 5.253 | 28.026 | — | — |

> `obs_evaluate_alerts` p99 outlier comes from rule-count growth across samples; typical case is sub-ms.

## Method notes

- `openclaw_plugin/` is not in `tsconfig include`; the script compiles it with
  `npx tsc` to a tmp dir before measuring (no new npm dependencies).
- Baseline date: 2026-08-20 (MDT B-ALL-2).
