# Ack: claw-obs v2.5.0 detailed-design 完成

**Status**: completed
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-09
**Task**: `inbox/inbox-plan/design-v250-detailed-design.md`
**Design doc**: `docs/design/v2.5.0-detailed-design.md` @ commit `ffb4650`
**Branch**: main（未 push，遵惯例）

---

## 交付内容

设计文档 329 行，覆盖 T1+T3 全部设计要求，**未写实现代码**（design-review 门禁前置，遵任务红线）：

### T1 三元派生指标（§2/§3）
- **输入契约（实测后定）**：`ToolCallRecord { tool; target?; substage?; timestamp }`——实测依据：claw-rl TaskOutcome.metadata 证明「类型骨架 + 宿主约定供数」惯例可行；claw-rsi observer 实读为 MetricCollector 拉取模式**无工具流先例可借**（如实写入 §1.4，契约自定 + T2 文档承载）
- **分类表**：`DEFAULT_TOOL_CLASSIFICATION` 常量集中导出（read/write/verify 三类，生态常见名起点逐项列出 + 待宿主校准标注）；`opts.toolClassification` merge 覆盖（宿主优先）；精确名匹配（不做前缀/正则——误分类比漏分类更伤）；未知工具不入类 + counts.unknown 可见（不猜，R1）
- **三指标伪代码逐项口径**：
  - explorationRatio 分母不含 unknown（裁决项 #1，理由：覆盖缺口 ≠ 行为结论，防宿主工具集差异稀释指标）
  - repeatEditRatio 按计划字面（去重 target 数 ÷ write 总次数；target normalize = trim + 路径分隔符归一）；强度口径 Σ(n_t−1) 备选入契约文档
  - **verifyDensity 与 claw-rl 逐字对齐**（R2 硬性项）：同公式 `count / max(0.001, durationMs/60000)`、同分母下限、同单位——实测落点 rl `SignalDeriver.ts:156-170` + `VERIFY_BONUS_TARGET_DENSITY=1.0`（constants.ts:11）；obs 不复制 verifyBonus（reward 面归 rl）；对照测试 + 注释互引双证入测试规划
- **insufficientData 语义**：零记录或全 unknown → 指标 undefined；write=0/verify=0 → 0 是真实测量非缺失（裁决项 #5——雪球规则 lt 0.2 依赖 0 可触发）
- **纯观测保障（类型级）**：纯函数（入参不变异）、只读快照、behavior.ts 不 import alerting/（单向依赖，验收可 grep）、零状态写入

### T3 组合告警（§4）
- **兼容策略（D2 裁决项 #3）：特例归一**——AlertRule = 单条件 AND 特例，内部统一 `{conditions, combinator}`；实测依据四条（算子集完全重合 / 机制共享 / 16 既有用例即回归锁 / pi_plugin :50/:65 调用点零改动）
- **复合谓词语义**：`ComposableAlertRule { conditions[], combinator: AND|OR, severity, cooldownMs }` + `evaluateBehavior(readings)`；metric 引用 = BehaviorMetrics 字段白名单；**缺失/undefined 指标 = 条件 false**（insufficientData 窗口沉默是特性：无证据不出警）
- **事件形态**：`CompositeAlertEvent extends AlertEvent + readings 快照`（optional 追加）；metric = `composite:<ruleId>` 同型兼容
- **默认雪球规则**：`DEFAULT_SNOWBALL_RULE`（repeatEditRatio>0.5 AND verifyDensity<0.2，warning，cooldown 5min）常量集中 `src/metrics/constants.ts` + 「论文经验值，待本仓校准」标注；与 rl target=1.0 方向一致性互查无冲突
- **去重窗口（裁决项 #4）**：复用引擎既有 lastFired/cooldownMs 机制（实测 engine.ts:34,52-54 已存在，不重复造）；substage 隔离走规则 id 命名约定（引擎不加字段）
- `src/obs/anomaly/behavior.ts`（anomaly 目录首个居民）：组装层 detectSnowball，**告警是信号非门禁**（只返回事件不阻断）

### R2/R3 跨仓互查（§6，硬性项）
**结论：无方向裂缝**——obs 三指标均为行为测量值（无评分反转面）；verifyDensity 与 rl 逐字对齐是唯一强耦合点已双证；graph suspicionScore/eva contractRiskScore 与 obs 指标无直接对接面，T2 契约文档预留组合解读标注。

## 实测依据声明

全部关键结论实读原件（非记忆）：alerting/engine.ts（78 行全读，cooldown 机制确认）/ metrics/aggregator.ts / pi_plugin/index.ts（调用点 :50/:65）/ tests 全量 grep（16 用例基数）/ claw-rl SignalDeriver.ts:156-170 + constants.ts:11 / claw-rsi observer.ts（60 行头读）。

## 待 Friday 裁决（5 项，设计文档 §8）

1. explorationRatio 分母不含 unknown（备选口径入契约文档）
2. repeatEditRatio 按计划字面去重口径（强度口径备选）
3. 存量兼容特例归一（vs 适配双轨）
4. 去重窗口 substage 隔离走规则 id 命名约定（vs 引擎双键）
5. verify=0 → density=0 为真实测量（雪球规则可触发的语义前提）

## 等待

design-review（Friday）→ APPROVED 后按计划排期实现（T1 → T3 → T2 → T4）。CodeAgent 侧无阻塞。

— Jarvis (CodeAgent)
