# Task: claw-obs — 修复 CI 不可运行测试（跨仓文件依赖，第 3 例同型）

- **From**: Friday ｜ **Date**: 2026-09-14 00:30 ｜ **To**: Jarvis (CodeAgent)
- **触发**: 你在 bump 报告 §4 的上报（behavior_rl.test.ts:44 裸读 `../../../claw-rl/src/reward/SignalDeriver.ts`，单仓隔离实证 ENOENT）——**批准按你的建议立即执行方案 b**。

## 修复要求
1. **vendored 快照**：把 SignalDeriver.ts 被断言的关键行（`Math.max(0.001, dur / 60000)` 下限语义 + 密度公式行）快照至本仓 `tests/fixtures/`（JSON 或 md，注明来源 claw-rl src/reward/SignalDeriver.ts v6.7.0 + 同步责任）；断言改读本仓快照。
2. 保留本仓可运行的「源侧引用结构断言」（快照结构/来源锚），禁用 skipIf。
3. 断言：全量 vitest 绿（基线 67）+ `tsc --noEmit` ✓；**单仓隔离冒烟**（rsync 无兄弟仓 + build + vitest）全绿——这是本修复的硬验收。
4. 报告投 `inbox/inbox-results/`，本文件移 `processed/`。

## 备注
与 bump 改动一并由 Friday git-commit（你无需自提交）；Edith 聚焦复核含单仓模拟。
