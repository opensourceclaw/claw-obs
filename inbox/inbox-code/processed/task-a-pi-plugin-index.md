# Task A: claw-obs pi_plugin/index.ts

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-22
**Stage**: code
**SubStage**: implementation
**Priority**: High
**PipelineId**: pipeline-20260822-obs-pi-adapter
**Project**: claw-obs

---

## Task

Create `pi_plugin/index.ts` — 6 AgentTool definitions.

## Tools

### obs_add_alert_rule
- params: `{ rule: object }` (rule: { id, metric, threshold, comparison, severity, cooldownMs })
- calls: `ObsPlugin.addAlertRule(rule)`

### obs_evaluate_alerts
- params: `{ metric: string; value: number }`
- calls: `ObsPlugin.evaluateAlerts(metric, value)`

### obs_alert_stats
- params: `{}`
- calls: `ObsPlugin.alertStats()`

### obs_collect_metrics
- params: `{ component: string; metrics: object }`
- calls: `ObsPlugin.collectMetrics(component, metrics)`

### obs_aggregate_metrics
- params: `{}`
- calls: `ObsPlugin.aggregateMetrics()`

### obs_export_dashboard
- params: `{}`
- calls: `ObsPlugin.exportDashboard()`

## Pattern

obs is NOT ESM. Create `ObsPlugin` instance, call `plugin.initialize({})` then wrap each method in AgentTool.

## Reference

- `claw-cog/pi_plugin/index.ts` (template)
- `claw-obs/openclaw_plugin/index.ts` (tool definitions)

## Verification

- `npx tsc --noEmit` or create `tsconfig.pi.json` if needed
- Write reply to `inbox/inbox-results/task-a-pi-plugin-index-complete.md`
