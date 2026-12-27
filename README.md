# claw-obs

<div align="center">

**Observability Module for Agent**

*Tracing · Metrics · Alerting · Anomaly Detection*

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Version](https://img.shields.io/badge/Version-2.7.0-blue.svg)](https://github.com/opensourceclaw/claw-obs/releases/tag/v2.7.0)
[![CI](https://github.com/opensourceclaw/claw-obs/actions/workflows/ci.yml/badge.svg)](https://github.com/opensourceclaw/claw-obs/actions/workflows/ci.yml)

</div>

---

## Project Overview

claw-obs is the **Observability Module** for agent: threshold and
composite alerting, metrics aggregation with dashboard export, process-behavior
metrics with snowball early-warning detection, progress-stall detection, and a
report-only resource budget surface — all in-process, TypeScript, zero external
services.

One design discipline runs through every module: **observation must never block
a pipeline**. Alerts are signals, not gates; collector failures are returned,
never thrown; halting is always the caller's decision.

### Core Features

| Feature | Description |
|---------|-------------|
| **Alert Rules** | Metric/threshold rules (`gt/lt/gte/lte`), severities `info/warning/critical`, per-rule cooldown |
| **Composite Alerting** (v2.5.0) | Multi-condition rules with `AND/OR` combinator; composite events carry the full metric snapshot |
| **Metrics Aggregation** | Per-component samples → min/max/avg aggregates, trends, full dashboard export |
| **Behavior Metrics** (v2.5.0) | Exploration / repeat-edit / verify-density per substage window — pure observation, zero decision influence |
| **Snowball Early Warning** (v2.5.0) | Assemble-only anomaly detector over behavior metrics; never throws, never blocks |
| **Stall Detection** (v2.6.0) | Sliding-window, three fail-safe criteria: repeated error signature, token burn with no new files, stage duration above p95 × k |
| **Resource Budget** (v2.6.0) | Report-only token / wall-clock / cost limits with actual ÷ limit ratios — never halts anything itself |
| **Process-Event Stream** (v2.6.0) | Append-only JSONL at `.claw-obs/process-events.jsonl`; empty batches create no file |
| **Dual Plugin Surfaces** | OpenClaw plugin (6 `obs_*` tools) + pi agent adapter wrapping the same engines |

### Why claw-obs?

Agents usually get "observability" by tailing logs or bolting on a SaaS APM
agent. claw-obs implements the measurement machinery in-process instead:

- **Signals, not gates**: every detector returns events; the pipeline owner
  decides what to halt
- **No fabricated numbers**: an undeclared limit means unlimited, unmeasured
  usage means "cannot judge" — missing data never becomes a made-up metric
- **Fail-safe by contract**: malformed windows disable the affected stall
  criterion rather than risking a false alarm
- **Pure cores, one I/O boundary**: detection logic is pure; only the event
  stream module touches the filesystem
- **Cross-repo locks**: `verifyDensity` is verbatim-aligned with claw-rl's
  SignalDeriver (same formula, same floor, same unit)

---

## Competitive Analysis

We compare claw-obs against the most common agent-observability approaches:
**manual log tailing**, **ad-hoc metric scripts**, and **heavyweight SaaS APM
platforms**.

Note: these are approach patterns; claw-obs is a dedicated in-process
observability runtime. The comparison highlights where a structured runtime
differs from patterns.

### Comprehensive Comparison

| Dimension | claw-obs | Log tailing | Ad-hoc scripts | SaaS APM platforms |
|----------|-----------|-------------|----------------|--------------------|
| Execution model | In-process, zero services | Human attention | Cron + scripts | SaaS agent + pipeline |
| Alerting | Threshold + composite AND/OR rules, cooldown | grep + eyeball | Per-script alerts | Rich, but external |
| Anomaly detection | Behavior metrics + snowball assembly, stall criteria | None | One-off heuristics | Generic infra anomaly models |
| Fabrication policy | Missing data is reported as missing — never invented | n/a | Often silently dropped | Vendor-dependent |
| Pipeline impact | Never blocks; failures returned | Interrupts humans | Fragile | Agent overhead + network |
| Data locality | Local append-only JSONL (`.claw-obs/`) | Terminal scrollback | Scattered files | Vendor cloud |
| Agent-aware semantics | Substage windows, verify-density, stall criteria aligned with the claw-* family | None | None | Infra-oriented, not agent-oriented |

### When to Choose Which

| Use Case | Recommended |
|----------|-------------|
| In-process, agent-aware observability with no external services | claw-obs |
| Composite alert rules + behavior anomalies in the claw-* family | claw-obs |
| Cross-organization dashboards and paging rotations | SaaS APM platform |
| Quick one-off check while debugging | Log tailing |

### Summary

Log tailing and ad-hoc scripts approximate *fragments* of observability;
claw-obs implements the machinery — rules, aggregation, behavior metrics,
fail-safe detectors, and an event stream — and exposes it as agent-native tools.

---

## Milestones and Progress

| Version | Date | Theme | Status |
|---------|------|-------|--------|
| v2.7.0 | 2026-11-30 | reload.turnHandover (#4) | Current |
| v2.6.0 | 2026-10-28 | Stall detection (3 fail-safe criteria) + resource budget surface + local process-event stream | |
| v2.5.0 | — | Composite alerting (AND/OR, full-snapshot events) + process behavior metrics + snowball early-warning (documented in module headers; no CHANGELOG entry) | |
| v2.4.0 | 2026-08-22 | pi agent adapter (`pi_plugin/`, same 6 tools via shared engines) | |
| v2.3.0 | — | Multi-metrics aggregation + dashboard export (`MetricsAggregator`) | |
| v2.2.0 | — | Alerting & notification engine (`AlertEngine`, behavior-frozen legacy surface) | |

### Upcoming

- Calibrate stall thresholds (`repeatErrorCount`, `noProgressWindows`,
  `durationP95Multiplier`) against real run distributions — current values are
  conservative starting points, pending calibration
- Host-side halting policies consuming `stall-suspected` / `budget-exceeded`
  events (claw-obs deliberately stays report-only)

---

## Installation

### Prerequisites

- **Node.js**: 18 or higher
- **npm**: Latest version
- Optional peer: `@earendil-works/pi-agent-core >= 0.84.2` (pi adapter only)

### Quick Install

```bash
# Clone the repository
git clone https://github.com/opensourceclaw/claw-obs.git
cd claw-obs

# Install dependencies
npm install

# Build the project
npm run build
```

### As OpenClaw Plugin

The plugin **id** is `claw-obs` (kind `observability`). The manifest lives at the
repository root, `openclaw.plugin.json` (standard family layout); the entry is
`./openclaw_plugin/index.ts` and `activation.onStartup: true` — the six
`obs_*` tools register automatically at gateway startup.

claw-obs is a **standalone (slot-less) plugin**: slot keys (`plugins.slots.`)
only exist for `memory` (claw-mem) and `contextEngine` (claw-ctx).
Observability has no runtime slot, so claw-obs is enabled by id — the
sanctioned enable path is the plugin CLI, which writes
`plugins.entries.claw-obs.enabled: true` for you:

```bash
openclaw plugins install <claw-obs.tgz-or-dir> --force --accept-capabilities
```

If your config uses the exclusive `plugins.allow` list, the id to list is
`claw-obs`:

```json
{
  "plugins": {
    "allow": ["claw-obs"]
  }
}
```

Plugin config schema: `{ "enabled": boolean (default true) }`.

### As Pi Agent Plugin

claw-obs also ships a **pi agent** adapter (`pi_plugin/`). The same six
observability tools are wrapped as pi agent `AgentTool` definitions (TypeBox
schemas) and execute through the same `AlertEngine` + `MetricsAggregator`
instances the OpenClaw plugin uses.

- **Entry**: `pi_plugin/index.ts`, exported as `./pi` from the package.
- **Peer dependency**: `@earendil-works/pi-agent-core >= 0.84.2`.

### Verify Installation

```bash
# Run the test suite (vitest, 19 test files)
npm test

# Check version
node -p "require('./package.json').version"
```

---

## Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                        claw-obs                                │
│                                                                │
│  AlertEngine                    MetricsAggregator              │
│  threshold + composite rules    collect → aggregate → trends   │
│  cooldown · history · stats     dashboard export               │
│       ↑   │                          ↑    │                    │
│       │   └── evaluate(metric,value) │    └── obs_* tools      │
│  snowball assembly (v2.5.0)          │                         │
│  behavior metrics per substage ──────┘                         │
│  exploration · repeat-edit · verify-density                    │
│                                                                │
│  Stall detection (v2.6.0, pure core)                           │
│  repeated error · token-burn-no-files · duration>p95×k         │
│  Resource budget (v2.6.0, pure core)                           │
│  tokens / wallClockMs / cost, actual÷limit ratios              │
│       ↓                                                         │
│  Process-event stream (JSONL, append-only)                     │
│  .claw-obs/process-events.jsonl — failures returned, not thrown│
│                                                                │
│  Faces: OpenClaw plugin (obs_* × 6, onStartup)                 │
│         pi agent adapter (obs_* × 6, same engines)             │
└────────────────────────────────────────────────────────────────┘
```

---

## Usage

### Via OpenClaw Tools (primary surface)

```json
{ "tool": "obs_add_alert_rule",
  "params": { "rule": { "id": "high-error-rate", "metric": "errors",
              "threshold": 10, "comparison": "gt",
              "severity": "critical", "cooldownMs": 60000 } } }

{ "tool": "obs_evaluate_alerts", "params": { "metric": "errors", "value": 42 } }

{ "tool": "obs_collect_metrics",
  "params": { "component": "planner", "metrics": { "tokens": 1200, "latencyMs": 850 } } }

{ "tool": "obs_aggregate_metrics", "params": {} }
{ "tool": "obs_export_dashboard", "params": {} }
{ "tool": "obs_alert_stats", "params": {} }
```

`obs_export_dashboard` returns the full `DashboardData`: `components`,
`aggregates` (`min/max/avg` per metric), and per-metric `trends`.

### Advanced · Source-Level Consumers

The plugin faces wrap the same engines. In-repo consumers import the modules
directly (the package exports map exposes the plugin face and `./pi`):

```typescript
import { AlertEngine } from "./src/alerting/engine";
import { MetricsAggregator } from "./src/metrics/aggregator";
import { detectSnowball } from "./src/obs/anomaly/behavior";
import { detectStall } from "./src/process/stall";
import { evaluateBudget } from "./src/process/budget";
import { appendProcessEvents } from "./src/process/event_stream";

const engine = new AlertEngine();

// Composite rule (v2.5.0): AND/OR over multiple conditions
engine.addComposableRule({
  id: "snowball:impl", severity: "warning", cooldownMs: 300000,
  combinator: "AND",
  conditions: [
    { metric: "repeatEditRatio", op: "gt", threshold: 0.5 },
    { metric: "verifyDensity", op: "lt", threshold: 1 },
  ],
});

// Snowball early-warning over tool-call records (never throws)
const events = detectSnowball(toolCallRecords, engine, { ruleIdSuffix: "impl" });

// Stall detection: fail-safe — malformed windows disable the criterion
const stall = detectStall(windows, thresholds, baseline);

// Budget: report-only, returns null unless a declared limit is exceeded
const exceeded = evaluateBudget({ tokens: 200000 }, { tokens: 150000 }, Date.now());

// Persist process events (append-only JSONL; failures returned, not thrown)
const res = appendProcessEvents(streamPath, [stall, exceeded].filter(Boolean));
```

Discipline guarantees: detectors are pure cores; the event stream is the only
filesystem touchpoint; `stall-suspected` and `budget-exceeded` are
observations — halting remains the caller's decision.

---

## Testing

```bash
# Run all tests (vitest, 19 test files)
npm test

# Watch mode
npm run test:watch
```

---

## Contributing

We welcome contributions from the community!

### How to Contribute

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Setup

```bash
git clone https://github.com/opensourceclaw/claw-obs.git
cd claw-obs
npm install
npm test
npm run build
```

---

## License

This project is licensed under the [Apache License 2.0](./LICENSE).

### Why Apache 2.0?

- **Permissive**: Allows commercial use and modifications
- **Safe**: Provides patent protections for contributors
- **Compatible**: Works well with other open source licenses
- **Industry Standard**: Used by Google, IBM, and other major projects

---

## Support

- **Issue Tracker**: [github.com/opensourceclaw/claw-obs/issues](https://github.com/opensourceclaw/claw-obs/issues)
- **Discussions**: [github.com/opensourceclaw/claw-obs/discussions](https://github.com/opensourceclaw/claw-obs/discussions)

---

<div align="center">

Made with love by the OpenSourceClaw Community

</div>
