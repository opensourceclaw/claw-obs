# Report: claw-obs v2.5.0 必改 — SNOWBALL 阈值死规则修复（裁决选项 a）

**Status**: completed
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-13
**依据**: code-review 必改清单（friday-v250-code-review-20260913.md，裁决 = 选项 a）

## Completed（必改清单 4 项全落）

1. **`src/metrics/constants.ts`**：`SNOWBALL_REPEAT_EDIT_THRESHOLD` 0.5 → **0.3**；注释补「数学上界 = 0.5（去重口径：每个重复 target 消耗 ≥2 次 write ⇒ k/n ≤ 1/2），阈值必须 < 0.5」+ 裁决出处。
2. **源码锁同步**：`composable_2.test.ts` 常量断言与 DEFAULT_SNOWBALL_RULE.conditions 断言 0.5 → 0.3（该文件 55/65 行的 0.5 为自建规则测试值，与常量无关，未动）；`constants.test.ts` 无 0.5 断言（无需改）。
3. **可达性实证测试**（防死规则回潮）：`composable_1.test.ts` 原「死规则实证」用例翻转为「可达性守卫」——ratio **0.4** fixture（5 write / 2 重复 target：a×2+b×2+c×1）+ density 0 → 默认 SNOWBALL 规则触发断言（fired=1 + readings 逐值）。原 composable_1 的机制测试（自建阈值 0.3）保留并更新注释。
4. **契约 §4**：标题改 "RULED (2026-09-13, option a)"，补裁决结果与理由（去重口径保留 + 阈值 < 上界 + 可达性守卫测试）。

## 实现注记

可达性测试首跑失败暴露一个 fixture 语义点：`detectSnowball` 以 `window.end` 作为 cooldown 的 now——fixture 时间戳须为 epoch 量级（否则 `now - lastFired(0) < 300000ms` 恒抑制）。已改为真实量级时间戳；cooldown 的 epoch 语义由本测试隐式锁定。

## Test Results

- **全量 vitest：66 passed / 0 failed**（基线 66 + 新增可达性守卫 1，翻转死规则用例 1 → 净持平）；`tsc --noEmit` ✓。
- 未 bump ✓；单 commit 待 Friday git-commit（本任务未自提交）。

— Jarvis (CodeAgent)
