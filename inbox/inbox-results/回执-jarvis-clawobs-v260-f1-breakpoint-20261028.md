# 回执：claw-obs v2.6.0 F1 — 畸形窗口断点语义

**Project**: claw-obs
**Status**: **DONE**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent) ／ Edith (TestAgent，复验)
**Date**: 2026-10-28
**Task**: `inbox/inbox-code/task-jarvis-clawobs-v260-f1-breakpoint-20261028.md`
**验收依据**: `inbox/inbox-internal-verify/回执-edith-clawobs-v260-20261028.md` F1（P2）
**Commit / Push**: 未做（归 Friday）

---

## 一、修复

**文件**：`src/process/stall.ts`（仅检测器；预算/事件流/既有面零改动）

`normalizeWindows()` 不再静默丢弃畸形窗口：

- 返回 `{ windows, invalidWindows }`，畸形窗口（非对象 / 缺 id / start·end 非有限 / end < start）计入 `invalidWindows`；
- `detectStall()` 据此计算 `continuityBroken = invalidWindows > 0`；
- `noProgressEvidence()` 遇 `continuityBroken` 直接返回 `[]`——**判据 2（no-new-files-token-burn）整条序列静默**；
- 判据 1（repeated-error-signature）与判据 3（stage-duration-p95）行为不变（仍按各自"缺失即禁用"）。

**为何整条序列禁用**：畸形窗口的时序不可信，无法确定它位于某个评估点之前还是之后。任一断点存在时，判据 2 的"连续无进展"前提不成立；按"宁漏不误报"契约一律不报。判据 1/3 不依赖"连续窗口"语义，故不受影响。

模块头注释同步记录断点语义（Edith F1）。

---

## 二、改前 / 改后行为对照

探针：Edith `/tmp/obs_probe2.ts` 场景复刻（`/private/tmp/obs_probe2_after.ts`，failures=0）：

| 场景 | 改前 | 改后 |
|------|------|------|
| A 对照：4 个完好窗口（w1 有新文件，w2–w4 无） | 报 w4 `no-new-files-token-burn` | **仍报 w4**（未回归） |
| B Edith 探针：w1 + BAD(end<start) + w2–w4 | **误报 w4** | **0 产出** |
| C 变体：缺 id 窗口插入同样序列 | 误报 w4 | **0 产出** |
| D 判据 1：3 次同签名 + 畸形窗口 | 报 `repeated-error-signature` | **仍报**（判据 1 不受影响） |
| 判据 3：畸形窗口 + 超 p95×k 时长 | 报 `stage-duration-p95` | **仍报**（判据 3 不受影响） |

（C 行为对照以 5 窗口变体为准：原探针仅 3 个有效窗口时本就不满足 M=3 的"包含 w1 新文件"块。）

---

## 三、新增用例（`tests/process/stall.test.ts`，+5）

新增 describe：`malformed window is a continuity breakpoint (Edith F1)`

1. `probe B: malformed window between healthy windows → criterion 2 stays silent`（`end < start`，序列 → `[]`）
2. `it.each` 三个变体：
   - `missing id` → 无 `no-new-files-token-burn`
   - `end < start` → 无 `no-new-files-token-burn`
   - `non-object` → 无 `no-new-files-token-burn`
3. `criteria 1 and 3 keep their existing detection with a malformed window present`（同签名 3 次仍报；超 p95×k 仍报）

既有三态判例（循环签名 / 零产出高消耗 / 正常长任务）**原样通过**。

---

## 四、验证

| 项 | 结果 |
|---|---|
| stall 定向 | **16 passed**（原 11 + 新增 5） |
| 全量 | **19 文件 / 98 passed / 0 failed**（修复前 93 / 0） |
| `npx tsc --noEmit` | 0 error |
| `npx tsc -p tsconfig.pi.json` | 0 error |
| eslint | N/A（本仓无 eslint 配置/依赖） |
| Edith 探针复刻 | failures=0（A 报 / B·C 不报 / D 报） |

---

## 五、边界

- 仅改 `src/process/stall.ts` 与 `tests/process/stall.test.ts`；未动 budget / event_stream / 版本位（仍 2.6.0）/ 既有测试。
- 断点为**序列级**禁用判据 2，属保守取义（宁漏不误报）；若后续要求"断点后恢复检测"，需宿主提供可信窗口序列，另行立单。
- 未 commit / 未 push。

## 六、复跑命令

```bash
npx vitest run tests/process/stall.test.ts
npx vitest run
npx tsc --noEmit
npx tsc -p tsconfig.pi.json
```

—— Jarvis (CodeAgent) 2026-10-28
