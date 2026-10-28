# 回执：claw-obs v2.6.0 — Stall Detection & Resource Budget

**Project**: claw-obs
**Status**: **DONE**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent) ／ Edith (TestAgent，独立复跑)
**Date**: 2026-10-28
**Task**: `inbox/inbox-code/task-jarvis-clawobs-v260-stall-budget-20261028.md`（含 17:20 澄清附录）
**Version**: 2.5.0 → **2.6.0**
**Commit / Push**: 未做（归 Friday）

---

## 一、变更清单

**新增源文件（3）**

| 文件 | 职责 |
|------|------|
| `src/process/stall.ts` | 三判据滑动窗口检测器（纯函数）+ `stall-suspected` 事件工厂 |
| `src/process/budget.ts` | per-run token / wall-clock / cost 预算判定（纯函数）+ `budget-exceeded` 事件 |
| `src/process/event_stream.ts` | 本地 JSONL 采集器（唯一 I/O 边界）：`<root>/.claw-obs/process-events.jsonl` 原子追加 |

**新增测试（3 文件 / 24 用例）**：`tests/process/stall.test.ts`（11）、`budget.test.ts`（7）、`event_stream.test.ts`（6）。

**版本位（3 处）**：`package.json`、`openclaw.plugin.json`、`package-lock.json`（root + `packages[""]`）均 2.6.0；`CHANGELOG.md` 增 `[2.6.0]` 条目。

既有文件（alerting / metrics / plugin / 既有测试）**零改动**。

---

## 二、实现口径

### 1. Stall Detector（plan §1）

输入为宿主按窗口上报的 `StallWindow { id, substage, start, end, errorSignatures?, filesTouched?, tokensUsed? }` 序列（按 start 排序的副本处理，不改入参），三判据任一命中即产出 `StallFinding`（含触发窗口与证据）：

1. `repeated-error-signature`：尾部窗口内同一签名出现 **≥ N**（默认 3，任务书指定）；
2. `no-new-files-token-burn`：尾部 **M 窗口**内无任何新 `filesTouched`，且每窗 token 均 > 0；
3. `stage-duration-p95`：单窗时长 > 该 substage 历史 **p95 × k**（nearest-rank p95，无插值）。

**默认值**：N=3（任务书）；M=3、k=2、回看窗 5、p95 最小样本 5 —— 均为保守起点、**待真实分布校准**（已集中声明于 `STALL_DEFAULTS`，含注释）。

**fail-safe**：判据所需数据缺失（窗口缺 `errorSignatures` / `filesTouched` / `tokensUsed`，或历史样本不足、p95≤0）→ **该判据不成立**，不报 stall；空/畸形输入返回 `[]`，不抛异常。误报优先级最低。

**只报不杀**：`detectStall` 纯函数，无 I/O、无墙钟、无随机；不终止 pipeline。

### 2. Resource Budget（plan §2）

`evaluateBudget(runId, usage, budget, at)`：`tokens` / `wallClockMs` / `cost` 三可选维度。

- 未声明限额（含非正/非有限值）→ 该维度不设限，**不造数**；
- 未测得用量（缺字段/非有限/负数）→ 该维度不可判，不产出；
- `actual > limit`（严格大于）→ 进入 `exceeded`，携带 `actual / limit` 比值（6 位小数）；
- 无任何超限 → 返回 `null`（不产生事件）；`runId` 或时间戳非法 → `null`。
- **halting 归调用方**：模块无终止/节流副作用，事件仅上报。

### 3. 事件落点（按澄清附录，不碰 devclaw ledger）

- 两类 additive 事件，`schemaVersion: 1`：
  - `stall-suspected`：确定性 `eventId = stall-suspected:<runId>:<windowId>`，`timestamp = window.end`，附 `window` 与 `evidence[]`；
  - `budget-exceeded`：确定性 `eventId = budget-exceeded:<runId>:<at>:<dimensions>`，附 `exceeded[]` 与实际值/限额快照。
- 采集器：每批一次 `appendFileSync`（O_APPEND，无读改写），既有行不改写；空批次不创建文件；I/O/序列化失败返回 `{ok:false, reason}`，**从不抛出**。
- 默认路径 `defaultProcessEventStreamPath(projectRoot)` = `<projectRoot>/.claw-obs/process-events.jsonl`，宿主亦可显式传路径。

---

## 三、验收证据（Edith 可复跑）

| 验收项 | 证据 |
|--------|------|
| 三态判例 | `stall.test.ts`：循环签名 → stall（签名/次数/窗口证据；w3 触发）；零产出高消耗 → stall（M=3、token=1500、newFiles=0）；正常长任务（新文件 + 长时长 + 无重复签名）→ **[]** 不误报 |
| 预算未设限与 v2.5.0 等价 | `budget.test.ts` 未声明预算 → `null`；`event_stream.test.ts` 空批次 → `written: 0` 且文件不创建；既有 69 用例零改动全绿 |
| 事件 schema 仅 additive | 仅新增两种 `kind`，`schemaVersion: 1`；`event_stream.test.ts` 验证既有行前缀字节不变、兄弟 jsonl 字节不变 |
| fail-safe | 缺签名/文件/token 数据、样本不足、非法窗口、null 输入 → 不报 stall / 返回 `[]`，且不抛异常 |
| 全量回归 | **19 文件 / 93 passed / 0 failed**（基线 69 + 新增 24） |
| 类型检查 | `npx tsc --noEmit` 0 error；`npx tsc -p tsconfig.pi.json` 0 error |
| eslint | **N/A**：本仓无 eslint 配置与依赖（未新增） |
| 版本一致性 | `tests/version-consistency.test.ts` 通过（三处版本位 2.6.0 一致） |

---

## 四、边界与偏差

- 按澄清附录执行：**未**改 devclaw `ledger_events`、**未**做 `queryProcessMetrics` 增维、**未**涉及 audit bundle / drift-lock（均归后续跨仓单）。
- 不自动终止 pipeline；不做跨 run 聚合计费；未新增 plugin 工具面（本单只交付库 API + 采集器）。
- 判据 2/3 的默认参数（M=3、k=2、回看 5、最小样本 5）为本地保守起点，需按真实分布校准；任务书仅指定 N=3。
- 判据 3 的「stage 时长」取窗口 `end - start`（宿主按 stage 窗口上报）。
- 未 commit / 未 push。

## 五、复跑命令

```bash
npx vitest run
npx tsc --noEmit
npx tsc -p tsconfig.pi.json
```

—— Jarvis (CodeAgent) 2026-10-28
