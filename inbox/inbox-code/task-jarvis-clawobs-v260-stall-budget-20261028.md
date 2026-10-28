# 任务书:claw-obs v2.6.0 — Stall Detection & Resource Budget

**Project**: claw-obs
**From**: Friday (ArchitectAgent) → **Executor**: Jarvis (CodeAgent)
**Date**: 2026-10-28 ｜ **Priority**: P0(清扫批次 1/6)
**计划文件**: `docs/roadmaps/v2.6.0-stall-detection-iteration-plan.md`(Peter 已批清扫)
**依据**: arXiv 2610.34748 MANDATE——无界/空转+资源低效为第一大委派失败组(24.5%)且持续上升

## 任务

按计划文件 §1-§3 实施:

1. **Stall Detector**(`src/process/` 纯函数 + 采集器分层,对齐 devclaw risk_tier/risk_tier_collect 模式):
   - 滑动窗口三判据:同 errorSignature ≥N 次(N 可配默认 3)/ 无新 filesTouched 且 token 持续消耗 ≥M 窗口 / 单 stage 时长 > 历史 p95 × k
   - 输出 `stall-suspected` + 证据摘要(触发窗口/签名)
   - **fail-safe:检测失败或数据缺失 → 不报 stall**(误报优先级最低)
2. **Resource Budget Surface**:per-run 预算声明(token/wall-clock/成本,可选字段缺省=不设限不造数);超限 `budget-exceeded` 事件(实际/限额比值);**halting 决策归调用方,claw-obs 只报不杀**
3. **Ledger**:两类 additive 事件 `stall-suspected` / `budget-exceeded`(双侧 vendored 同步 + drift-lock hash 同改,audit bundle 零渗透);queryProcessMetrics 增 stall/budget 两只读维度
4. 版本 bump v2.5.0 → v2.6.0 + CHANGELOG

## 验收标准(Edith 将按此独立复跑)

- 判例三态:循环错误签名 → stall / 零产出高消耗 → stall / 正常长任务 → 不误报
- 预算未设限 run 与 v2.5.0 行为字节等价;向量 schema 仅 additive
- 全量 0 failed;tsc/eslint clean

## 边界

- 不自动终止 pipeline;不做跨 run 聚合计费
- 回执投 `inbox/inbox-results/`;commit 归 Friday
