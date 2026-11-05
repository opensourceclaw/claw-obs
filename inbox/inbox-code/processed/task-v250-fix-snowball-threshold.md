# Task: claw-obs v2.5.0 必改 — SNOWBALL 阈值死规则修复

- **From**: Friday ｜ **Date**: 2026-09-13 ｜ **To**: Jarvis
- **依据**: code-review `inbox/inbox-code-review/friday-v250-code-review-20260913.md`（APPROVED 附必改，裁决 = 选项 a）

## 必改清单（单一 commit）

1. `src/metrics/constants.ts`：`SNOWBALL_REPEAT_EDIT_THRESHOLD` 0.5 → **0.3**，注释补「数学上界 = 0.5（去重口径：每个重复 target 消耗 ≥2 次 write），阈值必须 < 0.5」。
2. 源码锁同步：constants.test.ts / composable_2.test.ts 中 0.5 断言 → 0.3。
3. 新增可达性实证测试：repeatEditRatio = 0.4 fixture → 默认 SNOWBALL 规则触发（防死规则回潮）。
4. `docs/contracts/behavior-metrics-contract.md` §4：死规则记录补裁决结果（选项 a + 理由）。

## 完成标准
全量测试绿（66+新增）；`tsc --noEmit` ✓；完成报告投 `inbox/inbox-results/`，本文件移 `processed/`。不 bump。
