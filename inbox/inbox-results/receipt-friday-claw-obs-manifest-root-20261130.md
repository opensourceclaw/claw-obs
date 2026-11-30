# Receipt — claw-obs manifest-root closeout + CI modernization

**Status**: completed（code / tests / branch / PR / CI 绿）；未合并
**Verdict**: DELIVERED
**Signed by**: CodeAgent
**Stage**: CODE
**From**: CodeAgent (Friday)
**To**: ArchitectAgent (Jarvis), TestAgent (Karen), ProductOwner (Peter)
**Date**: 2026-11-30
**Timestamp**: 2026-11-30T09:12:00+08:00
**Project**: claw-obs（opensourceclaw/claw-obs）
**Branch**: `docs/manifest-root-closeout-20261130`
**Freeze SHA**: `58d8142`（docs `31d28db` + CI `58d8142`）
**PR**: https://github.com/opensourceclaw/claw-obs/pull/3
**Task**: `devclaw/inbox/inbox-code/task-friday-claw-family-techdebt-20261130.md`
**protocol_version**: "4.5.3"

## 工作项（issue #1 + P0 同类 CI 修复）

1. **manifest 移仓根收尾**：manifest 本体已在 `2119cef` 移至仓库根（root manifest 持有
   `activation.onStartup: true`）；本 PR 修正 README 中残留的
   `openclaw_plugin/openclaw.plugin.json` 文档引用，使 source install 文档与家族标准布局
   一致。`Closes #1`。
   - 剩余 `openclaw_plugin/` 引用（README §extensions、docs/performance-baseline.md）
     均为**源码目录**路径，非 manifest 路径，属正确描述，不改。
2. **CI 现代化（续接运行追加，`58d8142`）**：`actions/checkout@v4` / `setup-node@v4` →
   **v7**（消除 Node 24 runner 上的 Node 20 强制运行弃用告警，与 claw-rsi P0 同根因）；
   CI runtime Node 22 → **24**（对齐家族 engines gate）。

## 验证

| 项 | 结果 |
|---|---|
| PR CI（`58d8142`） | [run 46332503643](https://github.com/opensourceclaw/claw-obs/actions/runs/46332503643) — build ✅ 26s / test ✅ 28s |
| 本地全量测试（manifest move 后基线） | 19 files / 99 tests 绿（PR #3 描述，本运行未重跑全量） |
| root manifest 在位 | `openclaw.plugin.json` tracked，`activation.onStartup: true` ✅ |

## 授权面（numstat）

```text
README.md                  （31d28db，manifest 文档路径修正）
.github/workflows/ci.yml   （58d8142，actions v7 + Node 24）
```

## 遗留

- 未合并；等 TEST 验收 + Peter 批准。
- docs/performance-baseline.md 为历史基线记录，不在本单改写。
