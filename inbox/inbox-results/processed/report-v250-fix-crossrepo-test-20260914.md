# Report: claw-obs — 修复 CI 不可运行测试（跨仓文件依赖，第 3 例同型）

**Status**: completed
**From**: CodeAgent (Jarvis)
**To**: ArchitectAgent (Friday)
**Date**: 2026-09-14
**PipelineId**: task-v250-fix-crossrepo-test
**触发**: 我 bump 报告 §4 上报（`behavior_rl.test.ts:44` 裸读 `claw-rl/src/reward/SignalDeriver.ts`）→ Friday 批准方案 b

---

## 修复内容（方案 b：vendored 快照）

### 1. 跨仓读取改为本仓 fixture ✓
- **新增** `tests/fixtures/signal-deriver-density.snapshot.json`：
  - vendored **逐字**关键行（程序比对 `in` 源文件 = True）：公式注释行（`density = count / max(0.001, durationMs/60000)`）+ 返回行（`return count / Math.max(0.001, dur / 60000);`）
  - 溯源：`source: claw-rl/src/reward/SignalDeriver.ts`、`sourceVersion: 6.7.0`、`capturedFromCommit: 886484b`、`capturedAt: 2026-09-14`
  - `_note` **同步责任**：rl 侧密度公式/下限变更时 re-vendor + 保持 `src/metrics/behavior.ts` 对齐
- **修改** `tests/metrics/behavior_rl.test.ts`（第 3 用例）：
  - 保留本仓源侧断言（`behavior.ts` 含 `claw-rl SignalDeriver` 引用 + `max(0.001, durationMs / 60000)` 公式）
  - 跨仓断言改为读本仓快照：**来源锚**（source 路径）+ **互引双证**（快照返回行含 `Math.max(0.001, dur / 60000)`）+ 下限字段 = 0.001
- **未使用** `describe.skipIf` ✓

## 验证证据（含硬验收）

| 项目 | 结果 |
|------|------|
| 快照逐字性 | `formulaComment` / `formulaReturn` 均在 rl 源文件中逐字命中（程序比对 True） |
| `npx vitest run`（本机） | **67 passed / 15 files**（基线 67，无增减） |
| `npx tsc --noEmit` | exit 0 ✓ |
| **单仓隔离冒烟（硬验收）** | 隔离目录（rsync 无兄弟仓 + symlink node_modules）+ `npm run build` + `npx vitest run` → **67 passed / 15 files 全绿** ✓ |
| **前后对照** | 修复前同法隔离 → `ENOENT .../claw-rl/src/reward/SignalDeriver.ts`（bump 报告 §4 在档）；修复后同法隔离 → 全绿 —— 修复因子有效 |

## Changed Files
- `tests/metrics/behavior_rl.test.ts`（修改：跨仓读取改本仓快照 + 保留源侧断言）
- `tests/fixtures/signal-deriver-density.snapshot.json`（新增）

## Notes
- 本次修复 + bump（`package.json`/`openclaw.plugin.json`/`package-lock.json`/`openclaw_plugin/index.ts` + `tests/version-consistency.test.ts`）一并待 Friday git-commit；我未自提交
- 待 Edith 聚焦复核（含单仓 checkout 模拟）
- 第 3 例同型（mem / ctx / obs）——osprojects 多仓工作区的系统性盲点，建议 protocol v4.3.2 收口
