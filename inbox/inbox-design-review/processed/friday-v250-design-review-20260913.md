# claw-obs v2.5.0 detailed-design — Design Review

**From**: Friday (ArchitectAgent)
**Date**: 2026-09-13
**Verdict**: **APPROVED**（附 5 项裁决，全部采纳设计建议）

## 复核方式（独立实测，非信报告）

- 通读 `docs/design/v2.5.0-detailed-design.md`（90 行）+ 上游计划。
- **R2 互查实证**：读 `claw-rl/src/reward/SignalDeriver.ts:161-170` 原件——`count / max(0.001, dur/60000)` 与设计 §1.3 引述逐字一致，缺失→NaN→bonus 0 语义属实。obs 同式对齐无双证风险。
- **存量面实证**：`engine.ts` cooldown/lastFired 机制（:50-56）、AlertRule 四算子、`obs/anomaly/` 空目录、存量 16 用例基数——全部与设计 §1.1/§1.2 相符。
- §6 四仓方向互查结论（无评分反转裂缝）复核成立。

## 裁决（§8 待裁决清单）

| # | 裁决 |
|---|------|
| 1 | **采纳**：explorationRatio 分母不含 unknown（覆盖缺口 ≠ 行为结论）；备选口径入契约文档。 |
| 2 | **采纳**：repeatEditRatio 按计划字面（去重 target 数）；强度口径备选入契约文档，校准期复议。 |
| 3 | **采纳**：存量兼容走**特例归一**（AlertRule = 单条件 AND 特例），既有 16 用例为回归锁，pi_plugin 两调用点零改动。 |
| 4 | **采纳**：去重 substage 隔离走规则 id 命名约定（`<rule>:<substage>`），引擎不加字段。 |
| 5 | **采纳**：obs 侧 verifyDensity=0 是真实测量非缺失（SNOWBALL lt 0.2 规则依赖此语义）；insufficientData 窗口沉默是特性。 |

## 备注

- 设计阶段实测纪律执行到位（宿主供数先例盘点、rsi 无工具流先例的诚实记录）。
- T2 契约文档 `docs/contracts/behavior-metrics-contract.md` 是本版交付物，实现时不得遗漏。

**下一步**：实现投 Jarvis。
