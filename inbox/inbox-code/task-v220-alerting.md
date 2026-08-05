# Task: claw-obs v2.2.0 — Alerting & Notification System

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: P1
**PipelineId**: pipeline-20260805-claw-obs-v220
**Project**: claw-obs
**Version**: v2.2.0
**Stage**: CODE
**Project Location**: ~/workspace/osprojects/claw-obs/

---

## Background

claw-obs v2.1.0 has 4 tools. Observation is passive — no alerting when thresholds are breached.

Full plan: `docs/roadmaps/v2.2.0-alerting-iteration-plan.md`

---

## Scope

### 1. Threshold-Based Alert Rules
- Define rules: metric + threshold + severity
- Evaluation engine

### 2. Severity & Deduplication
- info/warning/critical levels
- Same alert not repeated within cooldown window

### 3. Notification Channels
- Log output, hook-based (claw-sec, claw-gov)
- Configurable delivery

### 4. Alert History
- Record alert events with timestamps

### 5. Version
`package.json`: 2.1.0 → 2.2.0

---

## Acceptance Criteria
- [ ] Alert rules evaluable
- [ ] Threshold breach triggers alert
- [ ] Deduplication works
- [ ] All 13 existing tests pass
- [ ] `npm run build` succeeds

---

## Output
Reply in `inbox/inbox-results/`

## Project Location
`~/workspace/osprojects/claw-obs/`
