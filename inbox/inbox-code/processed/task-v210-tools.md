# Task: claw-obs v2.1.0 — Expand Tools 1→4

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: P1
**PipelineId**: pipeline-20260805-claw-obs-v210
**Project**: claw-obs
**Version**: v2.1.0
**Stage**: CODE
**Project Location**: ~/workspace/osprojects/claw-obs/

---

## Background

claw-obs v2.0.1 has only 1 tool. Expand to 4: obs_metrics, obs_health, obs_events, obs_tracing.

Full plan: `docs/roadmaps/v2.1.0-observation-tools-iteration-plan.md`

---

## Scope

### 1. 3 New Tools
- `obs_metrics` — query component metrics
- `obs_health` — component health check  
- `obs_events` — event stream query

### 2. Update Plugin Manifest
Register all 4 tools in `claw_obs_plugin/openclaw.plugin.json` under `contracts.tools`.

### 3. Version
`package.json`: 2.0.1 → 2.1.0

---

## Acceptance Criteria
- [ ] 4 tools registered (obs_metrics, obs_health, obs_events + existing)
- [ ] Tool schemas valid
- [ ] All existing tests pass
- [ ] `npm run build` succeeds

---

## Output
Reply in `inbox/inbox-results/`

## Project Location
`~/workspace/osprojects/claw-obs/`
