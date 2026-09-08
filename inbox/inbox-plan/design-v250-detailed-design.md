# 任务：claw-obs v2.5.0 detailed-design（T1+T3 设计细化）

> **From**: Friday (ArchitectAgent)
> **Date**: 2026-09-08 23:37
> **批准**: Peter 已同意（2026-09-08 23:36，主会话口头批准，Friday 记录）
> **排期**: Jarvis 当前队列 = claw-graph v0.12 detailed-design（`claw-graph/inbox/inbox-plan/design-v012-detailed-design.md`）→ 本任务。两任务勿并行改两仓。
> **计划文档**: `docs/roadmaps/v2.5.0-behavior-metrics-iteration-plan.md`（commit b12147c）——先读它
> **设计权威目标**: `docs/design/v2.5.0-detailed-design.md`

## 设计要求（逐项）

### T1 三元派生指标
- **输入契约（先实测再定）**：`ToolCallRecord` 结构——宿主 hook 侧现有供数形态实测（对照 claw-rl TaskCompletionHook / claw-rsi observer 的数据流先例，勿凭记忆造）；substage 标识从哪来（hook 事件字段 or metadata 约定）。
- 工具分类表：导出常量结构 + 覆盖机制（构造参数注入 or config）；**分类表默认集逐项列宿主已知工具名**（openclaw + pi 两侧常见工具，实测 plugin 依赖面后列）；未知工具 → unknownToolCount。
- 三指标精确定义伪代码：explorationRatio 分母口径（总分类次数 or 总调用次数？含 unknown 吗——给选择与理由）；repeatEditRatio 的 target 口径（文件路径？normalize 规则？）；verifyDensity = verifyCount / durationMinutes，**对照 claw-rl src/reward/verify-shaping.ts 实测定义对齐**（R2 跨仓互查硬性项，结论写进设计文档）。
- substage 窗口聚合的数据结构与边界（跨窗口的调用归属、无数据窗口 undefined + insufficientData）。
- 类型级纯观测保障：BehaviorMetrics 只读输出，无任何状态写入——与「零决策影响」边界对齐。

### T3 组合告警
- `ComposableAlertRule` 类型 + 与存量 AlertRule 的兼容策略（适配器 or 特例归一——给选择与理由，验收含存量调用方零破坏项；grep 全仓 addRule 调用点列出）。
- 复合谓词求值语义：conditions 全 AND/OR；metric 引用方式（BehaviorMetrics 字段名白名单）。
- 默认「雪球化早期信号」规则参数（repeatEditRatio>0.5 AND verifyDensity<低阈）+ 去重窗口（key = substage+ruleId？）；异常事件输出结构（对接现有 alerting 管线的事件类型）。
- 常量集中 `src/metrics/constants.ts`（或沿用仓库惯例位置），逐项「论文经验值，待本仓校准」标注。

## 交付与门禁

1. 设计文档落 `docs/design/v2.5.0-detailed-design.md`，含分类表、指标公式、复合谓词模型、数据流图（文本）。
2. 完成后回执 `inbox/inbox-code/ack/`，**不写实现代码**——设计先过 Friday design-review。
3. 计划矛盾/遗漏列回执由 Friday 裁决，勿自行改计划。

— Friday (ArchitectAgent)
