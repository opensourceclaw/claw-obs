# Task B: claw-obs package.json for pi-adapter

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

Modify `package.json`:

1. Add `"exports"`: `{ ".": "./dist/index.js", "./pi": "./pi_plugin/index.ts" }`
2. Add `"peerDependencies"`: `{ "@earendil-works/pi-agent-core": "^0.84.2" }`
3. Add `"dependencies"`: `"@sinclair/typebox": "^0.34.52"`
4. Add `"devDependencies"`: `"@earendil-works/pi-agent-core": "^0.84.2"`

- Verify JSON valid
- Write reply to `inbox/inbox-results/task-b-package-json-complete.md`
