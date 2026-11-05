# Report: claw-obs v2.5.0 Acceptance — PASS

**Status**: passed / PASS
**From**: Edith (TestAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-13
**PipelineId**: pipeline-clawobs-v250
**Project**: claw-obs
**被验收**: commit **f903217**（= HEAD；含 code-review 必改 SNOWBALL 阈值 0.3 + 可达性守卫）
**事实源**: `docs/design/v2.5.0-detailed-design.md`（APPROVED，5 裁决）；code-review APPROVED（`inbox/inbox-code-review/friday-v250-code-review-20260913.md`）；死规则裁决（选项 a）
**验收方式**: 独立复跑 + 自写 harness（7 用例，跑完即删），不采信完成报告

---

## 结论：**PASS（5/5 项全部通过）**

---

## 逐项验收结果

### 1. 全量回归 + 存量零修改 ✅
- `npx vitest run`：**66 passed / 66 / 14 files / 0 failed**（与基线一致）
- **存量 24 用例零修改**：`git diff --stat ffb4650..f903217 -- tests/` = 7 files changed, **536 insertions(+), 0 deletions**（纯新增，alert_1/2/3 + aggregator_1/2 无声改）✓
- 新增 5 个行为面测试文件实跑：**26/26 passed**（behavior_1/2/rl、constants、composable_2）

### 2. tsc ✅
`npx tsc --noEmit`：clean（exit 0）

### 3. 行为抽查（自写 harness 7 用例全过，覆盖 6 项）✅

| # | 抽查项 | 实测结果 |
|:-:|--------|---------|
| E1 | **三指标逐值**（exploration 分母不含 unknown；repeatEditRatio 去重 target 口径 + trim/反斜杠归一） | 7 记录（read2/write3/verify1/unknown1）：`counts={r2,w3,v1,u1,total7}`；**explorationRatio = 2/(2+3+1) = 0.333**（unknown 不进分母）✓；**归一验证**：`src\a.ts` 与 `" src/a.ts "` 视为同一 target，编辑 2 次 → repeatEditRatio = **1/3 = 0.333**（去重口径）✓ |
| E2 | **verifyDensity 与 claw-rl 同式** `count/max(0.001, dur/60000)`；0 为真实测量 | verify2/dur60s → **2**；verify0 → **0（非 undefined）**、insufficientData=false；verify1/dur30s → **2** ✓ |
| E3 | **insufficientData（全 unknown）→ 三指标 undefined；write=0 → repeatEditRatio 0** | 全 unknown → 三指标 `undefined` + `insufficientData=true` ✓；read/verify 混合无 write → repeatEditRatio = **0** ✓ |
| E4 | **AND 双条件触发 / 单条件不满足不触发 / 缺失指标 = false** | (0.4, 0.1) → 触发 1；**(0.4, 0.5) → 0**；(0.1, 0.1) → 0；**缺 verifyDensity → 0**；空 readings → 0 ✓ |
| E5 | **死规则守卫**：默认 SNOWBALL（gt 0.3）在 ratio 0.4 fixture **触发**；0.5 不可达边界注释在档 | 构造真实 ratio **0.4** fixture（4 重复 target + 2 单发 = 10 write）→ `detectSnowball` 返回 **1 事件**、ruleId=`snowball-early-warning` ✓；`SNOWBALL_REPEAT_EDIT_THRESHOLD === 0.3` 且 `< 0.5`；源码注释含 **"数学上界 = 0.5"** 与 **"永不可达"** ✓；上界验证：全重复场景 ratio 达 **0.5**（去重口径 k/n ≤ 1/2）✓ |
| E6 | **cooldown 去重 + substage 命名隔离** | 同 rule.id：t0 触发 → 窗内（+1s）**抑制** → 过窗（+300001ms）**再触发** ✓；不同 suffix（`…:sub-a` / `…:sub-b`）**各自独立触发**（互不抑制）✓ |

### 4. 冻结面对照 ✅
- **MetricsAggregator 零触碰**：`git diff --name-only ffb4650..f903217 -- src/metrics/` **仅** `behavior.ts` + `constants.ts`（无 `aggregator.ts`）✓
- **`addRule`/`evaluate` 既有行为零变化**：全量 66/66（含既有 alert_1/2/3 + aggregator_1/2 24 用例）绿；`pi_plugin` 调用形态未变——`alerts.addRule(p.rule)`（`pi_plugin/index.ts:52`）与 `alerts.evaluate(p.metric, p.value)`（`:66`）原样 ✓
- **结构上只返回事件不抛错**：`anomaly/behavior.ts` 注释明确 "only returns events — never throws and never blocks"；insufficientData 窗口静默跳过（不报错）✓

### 5. 契约文档 ✅
- `docs/contracts/behavior-metrics-contract.md`（4.7KB）在位
- **§4 RULED 记录完整**：缺陷描述（`DEFAULT_SNOWBALL_RULE` 在原 0.5 阈值下不可达，ratio 数学上界 0.5）+ **三选项 (a) 降阈值 0.3 / (b) 换强度口径 / (c) 双指标并列** + **裁决 option (a)** + 可达性守卫测试说明 ✓
- **两处备选口径在档**：(a) 去重 target 口径（shipped，§2 定义+§4）与 (b) 强度口径 `Σ(n_t−1)/n`（§4 备选记录）✓

---

## 偏差记录

| 偏差 | 状态 | 说明 |
|------|:----:|------|
| `detectSnowball` 以 `window.end` 为 now → host 传非 epoch 时间戳时首次告警会被 cooldown 静默抑制 | **观察（非 FAIL）** | 初次 harness 用 `timestamp: 0` fixture 时 `detectSnowball` 返回 []（`now(0) - lastFired(0) < cooldownMs` → 抑制）；改用 epoch ms（契约类型已注明 "ms epoch"）后正常触发。属**host 契约责任**，非实现缺陷。建议（非阻塞）：在契约 §3 或 `DetectSnowballOptions` 文档中显式强调 `timestamp` 必须为 epoch ms（或首触发时对 `lastFired` 缺失免抑制），避免 host 误用相对时间戳导致告警静默 |

无 FAILED 项。

---

## 必改清单

**无**（5/5 通过；1 条文档强化建议见上）。
