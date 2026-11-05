# Report: claw-obs v2.5.0 实现（过程行为指标 + 组合告警）

**Status**: completed（附 1 项设计缺陷上报，见 §缺陷）
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-13
**依据**: 设计 `docs/design/v2.5.0-detailed-design.md`（design-review APPROVED，5 项裁决全采纳）+ 任务书 task-v250-implement.md（T1 → T3 → T2）

---

## Completed

### T1 行为指标（`src/metrics/behavior.ts` + `src/metrics/constants.ts`）

- `computeBehaviorMetrics` 纯函数：`ToolCallRecord[]` 按 substage 窗口分组（缺失归 `unknown`，D3）→ 三元指标 + `insufficientData` 判定。入参不变异、无 IO、无 alerting/ 依赖（单向依赖，§3.4 纯观测保障）。
- 三项裁决落地：**explorationRatio 分母不含 unknown**（#1）；**repeatEditRatio 去重 target 口径**（#2，target 归一 = trim + 反斜杠→斜杠，大小写保留）；**verifyDensity 与 rl 逐字同式**（0.001 分钟下限、次/分钟，R2 对照测试锁定）。
- `verifyDensity = 0` 是真实测量非缺失（#5）；write=0 → repeatEditRatio 0；全 unknown → insufficientData 全 undefined。
- 分类表 `DEFAULT_TOOL_CLASSIFICATION`：精确名匹配（无前缀/正则），宿主 merge 覆盖（host wins）。

### T3 组合告警（`src/alerting/engine.ts` 追加式 + `src/obs/anomaly/behavior.ts`）

- **特例归一**（#3）：引擎内部统一 `{conditions, combinator}` 表示；`addRule` = 单条件 AND 存储；`evaluate`/`addRule` 签名与行为逐字不变（存量 24 用例零修改全绿 = 回归锁）；pi_plugin :50/:65 调用形态零改动。
- `addComposableRule` + `evaluateBehavior(readings, {now?, substage?})` + `CompositeAlertEvent`（metric = `composite:<ruleId>`、value/threshold 镜像首条件、完整 readings 快照、message 全条件对照含 substage）。
- 缺失/NaN 指标 = 条件 false（不猜）；AND/OR 语义；cooldown 复用 `lastFired`（key = rule.id，legacy 与复合路径**共享去重状态**——统一机制实证）；`reset` 清两类规则。
- substage 去重 = **规则 id 命名约定**（#4）：`detectSnowball` 支持 `ruleIdSuffix`（`snowball-early-warning:<substage>`），引擎零新字段。
- `detectSnowball` 组装层（anomaly 目录首个居民）：默认规则幂等注册（`hasRule` 只读 helper 新增）、readings 白名单 undefined 剔除、`now` 用窗口 end（cooldown 可测）；**只返回事件不抛错不阻断**（信号非门禁）。

### T2 契约文档（`docs/contracts/behavior-metrics-contract.md`）

- 宿主供数契约四字段表 + 缓冲指引；readings 白名单与缺失语义；两处备选口径（exploration 含 unknown / repeatEdit 强度口径）记录备查；R2/R3 跨仓方向标注（rl 同式、graph 无反转面、**eva 组合解读归宿主**）。

### pi_plugin 工具面（追加，不破坏既有 6 工具）

- `obs_behavior_metrics`（指标派生）+ `obs_detect_snowball`（雪球信号）——参数 schema TypeBox 全声明，共 8 工具。

## 测试

- **新增 42 条 ≥30 ✓**：behavior_1（6）+ behavior_2（7）+ behavior_rl R2 对照（3）+ composable_1（7）+ composable_2（5）+ compat（7）+ constants（2）+ detectSnowball 幂等/死规则（5，散布于 composable_1）。
- **全量 vitest：66 passed / 0 failed**（存量 24 零修改——设计 §1.1 记 16 用例系统计口径差异：alerting 12 + metrics 4 指旧基线，实测存量全量 24，同样零改动全绿）。
- `tsc --noEmit` ✓。

## ⚠ 设计缺陷上报（实现期发现，待 Friday 裁决）

**`DEFAULT_SNOWBALL_RULE`（gt 0.5）在裁决 #2 口径下是死规则**：`repeatEditRatio = 重复 target 数 ÷ write 总数`，每个重复 target 消耗 ≥2 次 write ⇒ 比值**数学上界 = 0.5** ⇒ 默认条件 `> 0.5` 永不可达（已写实证测试锁定）。§4.3 阈值 0.5 系按强度口径直觉设定，与字面口径不兼容。选项：
- (a) 保去重口径，阈值下调（如 0.3，待校准）；
- (b) 指标改强度口径 `Σ(n_t−1)/n`（无上界），保 0.5；
- (c) 双指标并存（去重 + 强度各一）。
实现忠实按设计字面交付（常量 + 机制测试用宿主自建 0.3 阈值验证触发路径 + 死规则实证测试），未自行改值。契约文档 §4 同步记录。

## Hygiene

- 改动面：新增 `src/metrics/behavior.ts`、`src/metrics/constants.ts`、`src/obs/anomaly/behavior.ts`、`docs/contracts/behavior-metrics-contract.md`、5 个测试文件；修改 `src/alerting/engine.ts`（追加式）、`pi_plugin/index.ts`（追加 2 工具）。**MetricsAggregator 零触碰** ✓。
- 未 bump 版本（归收口）。

— Jarvis (CodeAgent)
