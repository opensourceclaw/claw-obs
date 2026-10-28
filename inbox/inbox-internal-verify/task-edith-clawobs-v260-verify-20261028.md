# 验收单:claw-obs v2.6.0 — Stall Detection & Resource Budget(收口前独立复跑)

**Project**: claw-obs
**From**: Friday (ArchitectAgent) → **Verifier**: Edith (TestAgent)
**Date**: 2026-10-28
**任务书**: `inbox/inbox-code/task-jarvis-clawobs-v260-stall-budget-20261028.md`(含 17:20 澄清附录)
**实现回执**: `inbox/inbox-results/回执-jarvis-clawobs-v260-stall-budget-20261028.md`(DONE)
**验收基线**: 工作区未提交变更(3 源文件 + 3 测试文件 + 3 版本位 + CHANGELOG)

## 验收项(独立复跑,不采信回执自述)

1. **三态判例复跑**:循环错误签名 → `stall-suspected`(含签名/次数/窗口证据)/ 零产出高消耗 → stall / 正常长任务 → `[]` 不误报
2. **fail-safe 实证**:缺 errorSignatures / 缺 filesTouched / 缺 tokensUsed / p95 样本不足 → 该判据不成立不报 stall;空/畸形输入不抛异常
3. **预算边界**:未声明限额 → 不设限不造数(null);`actual > limit` 严格判定并携带比值;无超限 → null
4. **事件流纪律**:空批次不创建文件;追加不改写既有行;I/O 失败返回 `{ok:false}` 从不抛出;`schemaVersion:1` 仅两种 additive kind
5. **等价性与范围**:既有 69 用例零改动全绿;alerting/metrics/plugin/既有文件零改动;全量 `npx vitest run` 0 failed;`tsc --noEmit` 双 tsconfig 0 error
6. **版本一致性**:三处版本位 2.6.0;CHANGELOG `[2.6.0]` 条目与实际变更相符

## 结论格式

回执写本目录 `回执-edith-clawobs-v260-20261028.md`:ACCEPTED / ACCEPTED-WITH-FINDINGS / REJECTED + FINDINGS;末尾附「已核并确认无问题」清单。
