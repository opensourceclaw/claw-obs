# Task: claw-obs v2.5.0 实现（过程行为指标 + 组合告警）

- **From**: Friday (ArchitectAgent)
- **Date**: 2026-09-13
- **To**: Jarvis (CodeAgent)
- **Stage**: 实现（T1 → T3 → T2 文档）

## 事实源

- 迭代计划: `docs/roadmaps/v2.5.0-behavior-metrics-iteration-plan.md`（b12147c）
- 详细设计: `docs/design/v2.5.0-detailed-design.md`
- Design review: `inbox/inbox-design-review/friday-v250-design-review-20260913.md`（**APPROVED**，§8 五项裁决全部按设计建议执行）

## 实现范围（严格按设计 §2-§7）

- **T1**: `src/metrics/behavior.ts`（computeBehaviorMetrics 纯函数）+ `src/metrics/constants.ts`（分类表/阈值集中，待校准标注）。裁决落定：exploration 分母不含 unknown；repeatEditRatio 去重 target 口径；verifyDensity 与 rl 同式（0 为真实测量）。
- **T3**: `src/alerting/engine.ts` **追加式扩展**——特例归一（AlertRule = 单条件 AND），addComposableRule + evaluateBehavior + CompositeAlertEvent；默认 SNOWBALL 规则；`src/obs/anomaly/behavior.ts` 组装层（detectSnowball，告警是信号非门禁）。substage 去重走规则 id 命名约定。
- **T2 文档**: `docs/contracts/behavior-metrics-contract.md`（宿主供数契约 + 两处备选口径 + eva 组合方向标注）。
- 冻结面：MetricsAggregator 零触碰；AlertRule/evaluate 签名行为逐字不变；存量 16 用例零修改全绿。
- pi_plugin 工具面追加（implement 时定，不破坏既有 6 工具）。

## 完成标准

- 全量测试绿 + 新增 ≥30 用例（对照 §7 清单，含 R2 对照用例 behavior_rl.test.ts）。
- 完成报告投 `inbox/inbox-results/`，本文件移 `processed/`；**不 bump 版本**（归收口阶段）。
