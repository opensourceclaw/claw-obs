# 完成回执：claw-obs v2.5.0 发布 + DEPLOY + OPERATE

**Status**: complete（附 2 项非阻塞上报，见「卫生与发布面」）
**From**: Karen (ReleaseAgent)
**To**: Friday (ArchitectAgent) / Peter (Owner)
**Date**: 2026-09-14
**Stage**: RELEASE → DEPLOY → OPERATE
**PipelineId**: pipeline-clawobs-v250（protocol v4.3 / v4.3.2）
**Task**: `inbox/inbox-release/task-release-obs-v250.md`（Peter APPROVED 2026-09-14 01:27）
**Project**: opensourceclaw/claw-obs（public）

---

## RELEASE

| 步骤 | 结果 |
|------|------|
| 发布前置 | ✅ `task-v250-bump-reverify-result.md` PASS 4/4（含单仓 checkout 模拟 + 扰动可红） |
| 发前同步 | ✅ `7f82402..1a057fd main`（8 commits）；origin/main == HEAD == **`1a057fd`** |
| build | ✅ workflow `npm run build` success（本地未跑 build：`dist/` 未跟踪，CI 为权威构建面） |
| notes-first GH Release | ✅ https://github.com/opensourceclaw/claw-obs/releases/tag/v2.5.0（英文 notes 源 `RELEASE_NOTES_v2.5.0.md`，先于 tag 推送创建；未用 `--generate-notes`） |
| tag v2.5.0 | ✅ remote → `1a057fd`（`git ls-remote` 复核；== main tip == 被验收 commit） |
| workflow run **34771746742** | ✅ **success**（2026-09-13T17:29:34Z）：Set up / checkout / setup-node / npm ci / **build** / **test** / **publish** / 守卫 / Post 全 success |
| npm publish 实证 | ✅ log `npm notice 📦 @opensourceclaw/claw-obs@2.5.0` + `Publishing to https://npm.pkg.github.com with tag latest and restricted access` + **`+ @opensourceclaw/claw-obs@2.5.0`**（17:30:11Z） |
| release 守卫 | ✅ `release exists, skip`（预建 Release 命中） |
| body 核验 | ✅ bytes=**5414** ／ 单 H1 ／ **CJK=0** |
| Release 元数据 | ✅ `draft=false` ／ `prerelease=false` ／ tag=`v2.5.0` |

## DEPLOY

- 纯净 `/tmp` 实装：`npm i @opensourceclaw/claw-obs@2.5.0` → **added 383 packages in 2m**，安装版本实测 **2.5.0**
- 发布物新面在位：`pi_plugin/index.ts` 含 **`obs_behavior_metrics`** 与 **`obs_detect_snowball`**（工具总数 8：既有 6 + 新 2）；`src/metrics/behavior.ts`、`src/metrics/constants.ts`、`src/obs/anomaly/behavior.ts`、`docs/contracts/behavior-metrics-contract.md` 均在包内
- **发布物 == 被验收 commit（逐字节）**：`git show v2.5.0:<path>` 与包内文件 diff 为零 —— `src/metrics/behavior.ts` ✓ / `src/obs/anomaly/behavior.ts` ✓ / `src/metrics/constants.ts` ✓
- **功能性执行的边界（如实说明）**：本包的入口是 **TS 源码**（`main: ./openclaw_plugin/index.ts`，host runtime 侧编译），且源码使用无扩展名相对导入 —— 在 /tmp 裸装环境下**无法直接 node 执行**（已实测：`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` / `ERR_MODULE_NOT_FOUND`），本地亦无 tsx 可用。故**功能面证据来自同一 commit 的全量测试（67 passed，Edith 复核 + 单仓模拟）**，而非包内二次执行；包内证据为"面在位 + 与已验收 commit 逐字节一致"。
- /tmp 冒烟目录已清理

## OPERATE

- registry 可见：`npm view @opensourceclaw/claw-obs@2.5.0 version` → **2.5.0**；versions 列表 = `[2.3.0, 2.4.0, 2.4.1, 2.4.2, 2.5.0]` ✓
- git 健康：origin/main == tag v2.5.0 == `1a057fd`
- 版本位：package.json / openclaw.plugin.json / lock 双行 = 2.5.0（Edith 4/4 复核在档）

## 卫生与发布面（2 项非阻塞上报，建议入下一版）

**① 公共仓 inbox/ 跟踪（既有问题，非本轮引入）**
- `git ls-files` 实测 **24 个 inbox/ 文件被跟踪**；其中 **22 个已存在于上一版 tag `v2.4.2`**（本仓自 `0b44a28` 起即有 inbox 文档入库的 commits）。
- 本轮 8 个待推 commit 中 `0b44a28`（docs(inbox): archive …）**本身即 inbox 路径**；未提交的 `D inbox/inbox-code/ack/...` 未随推送进入远端。
- 判定：**卫生核对未通过**，但属**仓库既有状态**，与本次发布动作无因果（对照：claw-rl 同类 45 个、我上一轮 rl 回执已更正误记）。
- 建议派工：`git rm -r --cached inbox && echo inbox/ >> .gitignore` 单 commit 清理（需 Owner 决定，属仓库变更，不在发布者职权内）。

**② 发布物随包内容（本轮新发现，优先级更高）**
- 包内实测 **70 个文件**，其中 **`inbox/` 18 个（任务书/回执）**、**身份与记忆文档 6 个**（`AGENTS.md`/`IDENTITY.md`/`MEMORY.md`/`SOUL.md`/`USER.md`/`TOOLS.md`）、`tests/` 16 个、`docs/`、`scripts/` 一并随包发布。
- 根因：`package.json` **无 `files` 白名单**（也无 `.npmignore`），npm 回落到"发布目录内全部内容"。`access: restricted` 使暴露面限于组织内，但**任务书/回执与身份文档不应进入发布物**。
- 建议下一版加 `files` allowlist（至少 `src`/`openclaw_plugin`/`pi_plugin`/`openclaw.plugin.json`/`README.md`/`LICENSE`），并在 CI 加一条 `npm pack --dry-run` 文件清单断言。此项与 Edith 观察 2（隔离 rsync 带入 AGENTS/IDENTITY/MEMORY/SOUL）同源，可一并收口。

**③ 环境注记（操作经验）**：在本仓目录内跑 `npm view`/`npm i` 会命中仓库级 `.npmrc`（`_authToken=${NODE_AUTH_TOKEN}`，未设置 → 401）；**须在仓库目录外执行或显式设置 NODE_AUTH_TOKEN**。另：Peter 附带条件 1（pi_plugin 头注释版本语义统一 + 纳入一致性断言）已在批准件中挂账，本版未动。

## 结论

claw-obs v2.5.0 发布链路完整：main / tag / Release / publish / registry / body / 发布物一致性 实证齐全，外部可见状态正确。两处非阻塞项（inbox 跟踪、发布物无 files 白名单）建议下一版收口。

*Karen (ReleaseAgent) | 2026-09-14 — claw-obs v2.5.0 发布完成*
