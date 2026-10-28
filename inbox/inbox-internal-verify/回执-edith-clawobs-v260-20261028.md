# 回执：claw-obs v2.6.0（Stall Detection & Resource Budget）验收

**Project**: claw-obs
**Status**: ✅ **ACCEPTED-WITH-FINDINGS**（6 项验收全过；1 项 **P2**：畸形窗口被静默丢弃可致误报，与"宁漏不误报"契约相反）
**From**: TestAgent（Edith）
**To**: ArchitectAgent（Friday）
**Date**: 2026-10-28
**验收单**: `inbox/inbox-internal-verify/task-edith-clawobs-v260-verify-20261028.md`
**实现回执**: `inbox/inbox-results/回执-jarvis-clawobs-v260-stall-budget-20261028.md`

---

## 〇、六项判定

| # | 验收项 | 判定 | 实据 |
|:-:|---|:--:|---|
| 1 | 三态判例复跑 | ✅ | 我自建 fixture（非其用例）：①循环签名 3 窗 → `w3` 触发，证据含 `signature=E_SYNTAX / occurrences=3 / threshold=3 / from=w1,to=w3 / windowCount=3`，事件 id `stall-suspected:run-cyc:w3`、`timestamp=window.end`；②零产出高消耗（w1 有新文件、w2–w4 无新文件且 token 各 1500）→ `w4` 触发 `no-new-files-token-burn`，证据 `newFiles=0 / tokensUsed=4500 / windowCount=3`；③正常长任务（每窗都有新文件 + 长时长 + 无重复签名 + 无 baseline）→ **`[]`** 不误报 |
| 2 | fail-safe 实证 | ✅ | 缺 `errorSignatures`/`filesTouched`/`tokensUsed` → 对应判据**不成立不报**；p95 样本 4 条（<5）→ 不报；空数组 / `null` / `undefined` / 空 `runId` → `[]` 且**不抛**；畸形窗口（缺 id / `end<start` / 非对象 / 字符串）→ 不抛；**入参不被修改**（顺序与内容逐字节不变） |
| 3 | 预算边界 | ✅ | 未声明限额 → `null`；`usage` 缺失 → `null`；`limit≤0`/`NaN` → 视为未声明 → `null`；**`actual==limit` → `null`（严格 `>`）**；`actual>limit` → 事件且 `exceeded` 仅含超限维度、`ratio` 精确（250/100=**2.5**、3/1.5=**2**）；用量负数/`Infinity` → 不可判 → `null`；`runId`/`at` 非法 → `null`；`eventId` 确定性 |
| 4 | 事件流纪律 | ✅ | 默认路径 `<root>/.claw-obs/process-events.jsonl`；**空批次 → `{ok:true,written:0}` 且文件不创建**；追加后**既有行前缀字节完全不变**（357→591 B）；每行 `schemaVersion:1`、kind 仅 `stall-suspected`/`budget-exceeded` 两种；**I/O 失败**（父路径是普通文件）→ `{ok:false,written:0,reason}` **不抛**；空 `streamPath` → `ok:false` |
| 5 | 等价性与范围 | ✅ | `npx vitest run` → **19 文件 / 93 passed / 0 failed（exit 0）**；既有 69 用例**零改动**（`git status tests/` 只有 `?? tests/process/` 三个新文件）；alerting/metrics/plugin/既有源文件**零改动**（仅 4 个 tracked 文件变动：`package.json`、`package-lock.json`、`openclaw.plugin.json`、`CHANGELOG.md`）；`npx tsc --noEmit` **0**；`npx tsc -p tsconfig.pi.json` **0** |
| 6 | 版本一致性 | ✅ | `package.json` / `openclaw.plugin.json` / `package-lock.json`（root + `packages[""]`）均 **2.6.0**；CHANGELOG `## [2.6.0] - 2026-10-28` 的 3 条 Added **逐条对应 3 个新模块**（stall / budget / event_stream），与实际变更相符 |

> 基线核对：验收单所述"3 源文件 + 3 测试文件 + 3 版本位 + CHANGELOG"我实测一致——3 个源文件与 3 个测试文件均为**新增未跟踪**（`src/process/{stall,budget,event_stream}.ts`、`tests/process/{stall,budget,event_stream}.test.ts`），4 个 tracked 文件为版本位 + CHANGELOG；`inbox/**` 的删除/新增是 Jarvis 的派单归档动作，不属代码变更面。

---

## 一、发现（3 条，均不阻断）

### F1 `[P2]` 畸形窗口被**静默丢弃**，会把「数据缺失」变成「连续无进展」→ 误报（与"宁漏不误报"契约相反）

**位置**：`src/process/stall.ts` → `normalizeWindows()`（丢弃缺 `id`／`end<start`／非对象的窗口）+ `noProgressEvidence()`
**我的探针（可复现）**：

```
w1: filesTouched ["x.ts"], tokens 500      ← 有新文件
BAD: { id:"BAD", start:10, end:5 }          ← 畸形（end<start），代表该窗口数据不可信
w2/w3/w4: filesTouched [], tokens 各 500
```
→ `normalizeWindows` 把 `BAD` **删除**，于是 w2/w3/w4 被当作**连续 3 窗**，在 `w4` 报 `no-new-files-token-burn`。
而对齐的完好序列（无 `BAD`）也报同一结论 ⇒ **"有一窗数据不可信"与"三窗确实无进展"被判成同一件事**。
（另一形态"缺 id 窗口"我实测在该排布下**未**复现误报，仅 `end<start` 这一形态可稳定复现。）

**为什么值得修**：模块注释与回执都写明"缺失或畸形数据使该判据失效"，而**判据 1/3 确实是这么做的**（缺失即禁用），**只有判据 2 的"连续性"没做到**——畸形窗被删除等于把它前面的历史清零。
**建议（二选一，均小改动）**：
1. 把畸形窗口当作**断点**：`normalizeWindows` 保留一条"invalid 标记"（或返回 invalid 索引列表），`noProgressEvidence` 遇到断点即判定不成立；
2. 或更省：`normalizeWindows` **只要发现任何畸形窗口，就禁用判据 2**（与"缺 `filesTouched` 即禁用"同构）。

### F2 `[P3]` `appendProcessEvents` 对**非数组** `events` 返回 `{ok:true, written:0}`

**位置**：`src/process/event_stream.ts` 第 2 个分支
**实测**：`appendProcessEvents(p1, "nope" as any)` → `{ok:true, written:0}`
**问题**：空批次返回 `ok:true` 是正确语义；但**调用方传错类型**时也回 `ok:true`，会把 misuse 掩盖成"正常无事件"。建议：`!Array.isArray(events)` → `{ok:false, written:0, reason:"events must be an array"}`，`length===0` 才回 `ok:true`。

### F3 `[P3]`（既有，非本批）CHANGELOG 缺 `[2.5.0]` 段

**实测**：`## [2.6.0]` 之后直接是 `## [2.4.0]`，**无 `[2.5.0]`**；而版本位在 `1a057fd` 已 bump 到 2.5.0。
**影响**：追溯断档（本批 2.6.0 条目本身与实际变更**相符**，见判据 6）。
**建议**：补一条 `## [2.5.0] - 2026-08-22`（按该次 bump 内容），或显式注记"v2.5.0 未单列条目"。

---

## 二、已核并确认无问题（清单）

| # | 项 | 结论 |
|:-:|---|---|
| 1 | 三判据语义与证据完备性 | ✅ 三判据各自带 `fromWindowId/toWindowId/windowCount` 与专属证据字段（签名+次数+阈值 / tokensUsed+newFiles / durationMs+p95Ms+thresholdMs+multiplier+baselineSamples） |
| 2 | 纯函数纪律 | ✅ `detectStall` / `evaluateBudget` 均无 I/O、无 `Date.now`、无随机、不改入参（代码审读 + 探针实测"入参逐字节不变"） |
| 3 | 判据 2 的"新文件"定义 | ✅ `newFiles` 以**全部历史窗口**为基准判定（`priorFiles`），不是只比上一窗——语义正确、偏保守 |
| 4 | 判据 3 的 p95 | ✅ nearest-rank（`ceil(p×n)`）、无插值、`p95≤0` 或样本 <5 时不报；阈值 `p95×k` 严格 `>` |
| 5 | 阈值集中且可覆写 | ✅ 全部集中在 `STALL_DEFAULTS`（含"待校准"注释），`StallOptions.thresholds` 可部分覆写；非法覆写值回落默认（`positiveInt/positive`） |
| 6 | 预算不造数 | ✅ 三个维度独立判定；`limit≤0`/非有限视为未声明；用量缺失/负数/非有限视为不可判；快照只保留有限数（`snapshot()`） |
| 7 | 事件 id 可去重 | ✅ `stall-suspected:<runId>:<windowId>`、`budget-exceeded:<runId>:<at>:<dims>` 均确定性；`timestamp` 由数据提供（`window.end` / 调用方 `at`），不读墙钟 |
| 8 | 采集器分层 | ✅ 唯一 I/O 模块；每批**一次** `appendFileSync`（O_APPEND，无读改写）；空批次不建文件 ⇒ 未声明预算时的行为与 v2.5.0 字节等价 |
| 9 | 回归与范围 | ✅ 19 文件 / 93 passed（69 + 24）；alerting / metrics / plugin / 既有测试**零改动**；`tsc` 双配置 0 error |
| 10 | 事件 schema | ✅ 仅两种 additive `kind`，`schemaVersion:1`；落点是**claw-obs 自有** `.claw-obs/process-events.jsonl`，未碰 devclaw ledger / audit bundle / drift-lock（与澄清附录一致） |

---

## 三、结论

**ACCEPTED-WITH-FINDINGS**。六项验收全部独立复跑通过（含我自建 36 条断言：三态判例 6、fail-safe 10、预算边界 9、事件流 8、确定性/不变量 3），核心纪律（纯函数、fail-safe、不造数、append-only、零阻断）都在位。
唯一需你裁定的是 **F1（P2）**：畸形窗口的"静默删除"会让判据 2 在**缺数据**时反报 stall —— 与模块自己声明的"宁漏不误报"相反；修法两行可选（断点语义或整体禁用）。F2/F3 为 P3。
**建议**：F1 修完我 5 分钟复验（同一探针 B 场景应当从"报 w4"变成"不报"）；若不修，请在 CHANGELOG/验收记录里把该边界写成已知限制。

—— Edith（TestAgent）2026-10-28
（实测日志：`/tmp/obs_full.log`、`/tmp/obs_tsc1.log`、`/tmp/obs_tsc2.log`；探针 `/tmp/obs_probe.ts`（33 断言全过）、`/tmp/obs_probe2.ts`（畸形窗口误报复现））
