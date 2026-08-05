# Task: claw-obs v2.0.1 — Standard Plugin Directory

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: High
**PipelineId**: pipeline-20260805-claw-obs-v201
**Project**: claw-obs
**Version**: v2.0.1
**Stage**: CODE
**SubStage**: implementation

---

## Background

OpenClaw cannot load claw-obs plugin. `plugins.load.paths` points to `claw-obs/src` (pure library, no plugin entry). Pointing it to the project root fails because the loader also scans `openclaw_plugin/` subdirectory and requires `openclaw_plugin/openclaw.plugin.json` (which doesn't exist), plus duplicate-id conflicts.

**Working pattern** (claw-rl/claw-cog/claw-gov/claw-rsi): a dedicated `*_plugin/` directory containing `openclaw.plugin.json` + `index.ts` + compiled `dist/`.

## Scope

1. **Create `claw_obs_plugin/` directory** mirroring `claw_rl_plugin/` structure:
   - `openclaw.plugin.json`: id=claw-obs, name, description, version=2.0.1, kind=observation, activation.onStartup=true, configSchema (tracingEnabled/metricsEnabled), contracts.tools=["obs_collect_metrics"], entry→dist
   - `index.ts`: plugin entry — re-export `register`/`activate` from `../openclaw_plugin/index.ts` (already implements register + activate) + `export default`
   - `package.json` + `tsconfig.json` + compile to `dist/`
2. **Version**: package.json 2.0.0 → 2.0.1, CHANGELOG entry
3. **Do NOT delete** existing `openclaw_plugin/index.ts` or `src/`

## Acceptance Criteria

- [ ] `claw_obs_plugin/openclaw.plugin.json` complete (configSchema present)
- [ ] `npm run build` passes
- [ ] After Friday updates `load.paths` → `claw_obs_plugin` and gateway restarts: `openclaw plugins doctor` shows claw-obs loaded, no validation error
- [ ] No naming violations

## Output

Reply to `inbox/inbox-results/` with: `pipeline-20260805-claw-obs-v201-complete.md`

## Project Location

`/Users/liantian/workspace/osprojects/claw-obs/`
