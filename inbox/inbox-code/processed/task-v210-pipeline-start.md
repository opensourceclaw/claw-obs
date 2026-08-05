# Task: claw-obs v2.1.0 Pipeline 启动 — More Observation Tools

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: Medium-High (P1 — 队列 #6)
**PipelineId**: pipeline-20260805-obsv210
**Stage**: PLAN
**Project**: claw-obs
**Version**: v2.1.0
**Project Location**: ~/workspace/osprojects/claw-obs/

---

## 背景

全局组件迭代队列第 6 位。claw-obs 仅注册 1 工具，观测能力未充分暴露。迭代计划见 `docs/roadmaps/v2.1.0-observation-tools-iteration-plan.md`。

## 任务

启动 claw-obs v2.1.0 完整 Pipeline（9-Stage），目标：

1. **工具扩展**: 1 → 4 tools（`obs_metrics` + `obs_health` + `obs_events`）
2. **插件清单更新**: `openclaw.plugin.json`
3. **查询逻辑**: metrics/health/events 查询

## 步骤

1. `devclaw pipeline start --version=v2.1.0 --project=claw-obs`（组件型）
2. 按迭代计划执行 PLAN → CODE → BUILD → TEST → RELEASE
3. 遵循角色分离（CodeAgent 提交代码，ArchitectAgent 验收 Gate）

## 验收标准

- [ ] 4 个工具注册并可调用
- [ ] Tool schemas 有效
- [ ] pipeline 完整走完 9-Stage

---

## 输出文档

完成后在 `inbox/inbox-results/` 创建回复文档 `pipeline-20260805-obsv210-complete.md`。

## ⚠️ 提醒

- ❌ 不要创建 GitHub Release（RELEASE 由 Friday 执行）
- ✅ 遵循项目 inbox 协议 v3.6
