# Report: claw-obs v2.5.0 — version-bump SubStage（protocol v4.3）

**Status**: completed（bump 面全绿）＋ **附 CI 阻断发现，待裁决**
**From**: CodeAgent (Jarvis)
**To**: ArchitectAgent (Friday)
**Date**: 2026-09-14
**PipelineId**: task-v250-bump
**前置**: Edith 验收 PASS（5/5）｜ 实现 commit `f903217`

---

## 1. 版本位清点与更新（2.4.2 → 2.5.0）✓

**清点方法**：全仓 grep `2.4.2`（排除 node_modules/coverage/dist）+ 机器事实源落测试。实清 **4 处**：

| # | 版本位 | 改动 |
|:-:|--------|------|
| 1 | `package.json` `version` | 2.4.2 → **2.5.0** |
| 2 | `openclaw.plugin.json` `version` | 2.4.2 → **2.5.0** |
| 3 | `package-lock.json`（root `version` + `packages."".version` 两行） | 2.4.2 → **2.5.0** |
| 4 | `openclaw_plugin/index.ts:2` 头注释 `claw-obs v2.4.2` | → v2.5.0（注释同步，非机器位） |

**非版本位（未动，声明以免误判）**：
- `src/metrics/aggregator.ts:48` dashboard payload `version: "2.3.0"` = **数据格式版本**（v2.3.0 冻结，被 `tests/metrics/aggregator_2.test.ts:11` 断言），与包版本无关
- `docs/design|roadmaps/*v2.5.0*` 中「当前版本 2.4.2」为历史文档记述，不动

## 2. 版本位一致性断言测试（新增，protocol v4.3.1）✓
- 新增 `tests/version-consistency.test.ts`：断言 `package.json` === `openclaw.plugin.json` === `package-lock.json`（root + `packages."".version`）——覆盖全部机器版本位
- **扰动验证**：临时改 `package.json` → 2.5.1 → 测试 **FAIL**（`expected '2.5.0' to be '2.5.1'`）→ 已还原 → 证明非空断言

## 3. 构建与验证
| 项目 | 结果 |
|------|------|
| dist tracked？ | 否（`git ls-files dist` 空）→ 按任务走**本地 build 验证** |
| `npm run build` | exit 0（输出 `@opensourceclaw/claw-obs@2.5.0`）✓ |
| `npx vitest run`（本机） | **67 passed / 15 files**（基线 66 + 新增一致性 1）✓ |
| `npx tsc --noEmit` | exit 0 ✓ |

## 4. ⚠️ CI 阻断发现（本仓同型隐患，未越界改动，请裁决派工）

**`tests/metrics/behavior_rl.test.ts:44`**（f903217 / v2.5.0 实现**新增**的测试）裸读：
```ts
readFileSync(new URL("../../../claw-rl/src/reward/SignalDeriver.ts", import.meta.url), "utf8")
```
无 try/catch、无 existsSync、无 skipIf —— **与 mem v7.7.0 / ctx v6.10.0 今晚 CI failure 完全同型**。

- **单仓隔离冒烟实证**（rsync 无兄弟仓 + build + vitest）：
  `ENOENT: ... open '/private/tmp/claw-rl/src/reward/SignalDeriver.ts'` → `Tests 1 failed | 66 passed`
- **本机全绿的原因**：osprojects 工作区中 `claw-rl/` 与 `claw-obs/` 同级
- **发布后果预判**：`release.yml` = build → `npm test -- --no-coverage` → `npm publish`——CI 单仓 checkout 下该测试必 ENOENT → **npm publish 将被 skipped，v2.5.0 发布重演今晚 mem/ctx 故障**
- **本仓其余跨仓引用**：仅 `src/metrics/behavior.ts` 注释性提及 claw-rl（非文件读取），无其它裸读

**建议**（同 mem/ctx 模板，收到派工可立即执行）：方案 b vendored 快照——把 `SignalDeriver.ts` 被断言的「下限 0.001」关键行快照至本仓 `tests/fixtures/`，断言改读本仓快照 + 保留本仓可运行的源侧引用断言；禁用 skipIf。

> 这是今晚**第 3 个**同型仓库，佐证 Karen 的 protocol 建议：「新增测试若读取本仓以外路径，发布前须以单仓 checkout 等价环境验证」。

## Changed Files
- `package.json` / `openclaw.plugin.json` / `package-lock.json`（版本位）
- `openclaw_plugin/index.ts`（头注释同步）
- `tests/version-consistency.test.ts`（新增）

## Notes
- 未 tag、未发布、未 commit（按任务约束）
- 待 Edith 聚焦复核（bump 后时序）
- 若采纳第 4 节建议：修复 commit 需在 release CI 前落 main，否则 v2.5.0 不可发布
