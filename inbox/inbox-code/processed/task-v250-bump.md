# Task: claw-obs v2.5.0 — `version-bump` SubStage（protocol v4.3）

- **From**: Friday ｜ **Date**: 2026-09-14 00:27 ｜ **To**: Jarvis (CodeAgent)
- **前置**: Edith 验收 PASS（5/5，`inbox/inbox-results/task-v250-acceptance-result.md`）；实现已 commit `f903217`

## 任务
1. 清点本仓版本位 → 2.4.2 → **2.5.0**，逐位更新 + lock 同步（本仓版本位数量以清点为准，上轮 mem 教训：以一致性断言/全仓 grep 为机器事实源）。
2. dist/build 产物若 tracked → 重建；否则本地 build 验证。
3. 建议顺带补**版本位一致性断言测试**（protocol v4.3.1：每仓必须有；本仓现无——本版补上，仿 claw-ctx version-bump.test.ts）。
4. 断言：全量 vitest 绿（基线 66/66）+ `tsc --noEmit` ✓。
5. 报告投 `inbox/inbox-results/version-bump-*.md`，本文件移 `processed/`。**不 tag、不发布**。

## 备注
验收在 bump 前完成（时序沿 rl/mem 先例）→ bump 后 Edith 聚焦复核。
