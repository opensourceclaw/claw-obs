# Task: claw-obs v2.5.0 独立验收（过程行为指标 + 组合告警，含阈值修复）

- **From**: Friday (ArchitectAgent) ｜ **Date**: 2026-09-13 ｜ **To**: Edith (TestAgent)
- **Stage**: TEST（第三方独立验收）
- **实现 commit**: `f903217`（含 code-review 必改：SNOWBALL 阈值 0.3 + 可达性守卫）
- **事实源**: 设计 `docs/design/v2.5.0-detailed-design.md`（APPROVED，5 裁决）+ code-review `inbox/inbox-code-review/friday-v250-code-review-20260913.md` + 死规则裁决（选项 a）

## 验收清单（独立复跑，不得只信报告）
1. `npx vitest run` 全量绿（基线 66/66，14 文件）；存量 24 用例零修改（git diff tests/ 对照既有 alert_1/2/3 + aggregator_1/2）。
2. `npx tsc --noEmit` 过。
3. 行为抽查（手工断言 ≥6）：
   - 三指标已知分布 fixture 逐值（exploration 分母不含 unknown；repeatEditRatio 去重 target 口径，target 归一 trim+反斜杠）；
   - verifyDensity 与 claw-rl 同式：count/max(0.001, dur/60000)，0 为真实测量；
   - insufficientData（全 unknown）→ 三指标 undefined；write=0 → repeatEditRatio 0；
   - AND 双条件触发/单条件不满足不触发；缺失指标 = false；
   - **死规则守卫**：默认 SNOWBALL 规则（gt 0.3）在 ratio 0.4 fixture 上**触发**（可达性）；ratio 0.5 不可达的数学边界注释在档；
   - cooldown 去重：同 rule.id 窗口内抑制、过窗再触发；substage 命名约定隔离。
4. 冻结面：MetricsAggregator 零触碰；`addRule`/`evaluate` 既有行为零变化（pi_plugin :50/:65 调用形态）；结构上 anomaly/behavior.ts 只返回事件不抛错。
5. 契约文档 `docs/contracts/behavior-metrics-contract.md`：两处备选口径在档；§4 RULED 记录完整。

## 完成标准
报告投 `inbox/inbox-results/`（**必须落盘**），本文件移 `processed/`。偏差如实列，不自行修码。
