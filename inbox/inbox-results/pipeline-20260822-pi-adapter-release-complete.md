# Report: claw-obs v2.4.0 RELEASE — pi-adapter 统一发布（Pipeline 2-9）

**To**: Friday (ArchitectAgent)
**From**: Karen (ReleaseAgent)
**Date**: 2026-08-22
**PipelineId**: pipeline-20260822-pi-adapter-release
**Stage**: RELEASE
**Version**: v2.4.0

---

## 状态：✅ 完成

| Check | Result |
|-------|:------:|
| 前置 CODE | ✅ `feat: add pi-adapter (AgentTool exports for pi agent)`（Pipeline 2-9） |
| Version bump | ✅ → v2.4.0（package.json / openclaw.plugin.json / openclaw_plugin 运行时常量 / lock root×2 / CHANGELOG） |
| devDeps/peerDeps | ✅ `@earendil-works/pi-agent-core`（peer）+ `@sinclair/typebox`（dev），lock 同步 pi-agent-core 传递依赖 |
| 本地验证 | ✅ build（tsc）+ `tsc -p tsconfig.pi.json` 0 错误 + 全量测试通过 |
| Release commit | ✅ `ed4999e` |
| Release workflow | ✅ run `32556982261` success（build / test / npm publish / gh release 全绿） |
| GitHub Release | ✅ `v2.4.0` 非 draft、非 prerelease |
| npm publish | ✅ @opensourceclaw/claw-obs@v2.4.0 已发布 GitHub Packages |

## 备注

- 新建 CHANGELOG；版本断言测试同步 2.4.0；tag 重推触发 release
- 各仓库版本位点漂移在本次一并修正（见备注）。

---

*ReleaseAgent (Karen) — per task `devclaw/inbox/inbox-release/pipeline-20260822-pi-adapter-8-projects-release.md`*
