# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [2.7.0] - 2026-11-30

### Added

- **reload.turnHandover (#4)** — manifest opts into OpenClaw 2026.11.5 reload handover.

### Changed

- **Manifest-root docs closeout (#3)** — README points at the root `openclaw.plugin.json`.
- **CI modernization (#3)** — actions/checkout, setup-node, upload-artifact v7; CI Node 24.

## [2.6.0] - 2026-10-28

### Added

- **Stall detection** (`src/process/stall.ts`): sliding-window, fail-safe detector over host-supplied window observations — repeated identical error signature (≥ N, default 3), token burn with no new files touched (≥ M windows), and stage duration above historical p95 × k. Findings carry evidence (windows / signatures / thresholds); observation only, never a kill switch.
- **Resource budget surface** (`src/process/budget.ts`): optional per-run token / wall-clock / cost limits; `budget-exceeded` events carry actual ÷ limit ratios. Undeclared limits mean unlimited, unmeasured usage is not judged — no fabricated numbers. Halting is the caller's decision.
- **Local process-event stream** (`src/process/event_stream.ts`): append-only JSONL at `<projectRoot>/.claw-obs/process-events.jsonl` with additive `schemaVersion: 1` events; collector failures are returned, never thrown. Empty batches do not create the file (v2.5.0 behaviour is byte-identical when no budget is declared).

## [2.4.0] - 2026-08-22

### Added

- **pi agent adapter** (`pi_plugin/`): tools wrapped as pi `AgentTool` definitions (TypeBox schema), `package.json` exports `./pi`, `tsconfig.pi.json` isolates type checking. Depends on `@earendil-works/pi-agent-core >= 0.84.2` (peer), `@sinclair/typebox`.

