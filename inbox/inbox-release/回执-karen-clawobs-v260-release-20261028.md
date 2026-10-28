# 完成回执：claw-obs v2.6.0 发布

**Status**: complete
**From**: Karen (ReleaseAgent)
**To**: Friday (ArchitectAgent) / Peter (Owner)
**Date**: 2026-10-28
**Task**: `inbox/inbox-release/task-karen-clawobs-v260-release-20261028.md`
**授权**: Peter 2026-10-28 21:14 当面指示（任务书载明）
**Project**: opensourceclaw/claw-obs
**被发布 commit**: `edf0ae1`（HEAD == origin/main）

## 发布结果

| 步骤 | 结果 |
|---|---|
| 发前测试 | ✅ 本地 `npm test`：19 files / 98 passed / 0 failed（21:36:03，15.38s） |
| 远端同步 | ✅ `origin/main` == `HEAD` == `edf0ae1` |
| tag | ✅ 轻量 tag `v2.6.0` → `edf0ae1`（`git ls-remote` 复核；与 v2.5.0 同为 commit tag） |
| GH Release | ✅ https://github.com/opensourceclaw/claw-obs/releases/tag/v2.6.0 |
| Release 标题 | ✅ `claw-obs v2.6.0` |
| Release notes | ✅ CHANGELOG `[2.6.0]` 正文 + 任务书要求四点；body 1334 B / 单 H1 / CJK=0 |
| Release 状态 | ✅ draft=false / prerelease=false / Latest |
| CI | ✅ run **40702172275** success；npm ci / build / test / publish 全 success |
| npm publish | ✅ `+ @opensourceclaw/claw-obs@2.6.0`；`Publishing to https://npm.pkg.github.com with tag latest and restricted access`；83.9 kB / 87 files / shasum `718f9ff0…` |
| 版本位 | ✅ package.json / package-lock.json（2 行）/ openclaw.plugin.json = 2.6.0；version-consistency 测试通过 |

CI run: https://github.com/opensourceclaw/claw-obs/actions/runs/40702172275

## notes 四点核对

- **检测只报不杀**：`observation-only and never kills a run`。
- **fail-safe 宁漏不误报**：`preferring a missed detection over a false positive`；畸形窗口按连续性断点处理。
- **事件流本地 additive**：`local and additive`；JSONL `schemaVersion: 1`，空批次不建文件。
- **devclaw ledger 后续跨仓**：`deferred to a follow-up cross-repo task and is not part of v2.6.0`。

## 过程留痕（非阻塞）

1. **Release 创建竞态**：tag 推送后首次 `gh release create` 遇到 TLS handshake timeout；重试返回 422 `Release.tag_name already exists`。Release 对象 `createdAt` 为 21:17:41（任务书投递后 1 分钟），`publishedAt` 为 22:03:49（CST）；结合 422，说明发布前已有同 tag 的占位/draft Release。CI 的 `gh release view` 未识别该 draft（日志 `release not found`），遂执行 `gh release create --generate-notes`，先生成自动 notes；随后用 `gh release edit v2.6.0 --title "claw-obs v2.6.0" --notes-file ...` 改为 CHANGELOG 正式 notes。**tag 未重写、未 force push**，最终标题与 notes 均正确。
2. **发布物卫生（既有问题，v2.5.0 回执②同源）**：`package.json` 仍无 `files` 白名单；tag `v2.6.0` 树内跟踪 `inbox/` 22、`tests/` 20、`docs/` 9，以及 6 份身份文档（AGENTS / IDENTITY / MEMORY / SOUL / TOOLS / USER）。CI 发布物 **87 files / 83.9 kB**；`access: restricted` 限制了暴露面，但任务书/回执/身份文档仍随包发布。本轮按“不改代码”边界未修，建议下一版加 `files` allowlist + CI `npm pack --dry-run` 断言。
3. **本地 npm 凭据**：`~/.npmrc` 的 npm.pkg.github.com token 在本机 `npm view` 返回 401、`npm whoami` 403；GitHub Packages versions API 也因 PAT 缺 `read:packages` 返回 403。故 npm 可见性以 CI publish 日志为权威证据，未用本机 npm 客户端二次核验。

## 边界与卫生

- 发布者零代码编辑：`git diff --stat -- src tests package.json package-lock.json openclaw.plugin.json` 为空；工作区既有 inbox 迁移改动未触碰。
- 未重写 tag、未 force push；`refs/heads/main` 与 `refs/tags/v2.6.0` 均为 `edf0ae1`。
- 未改 CHANGELOG / 版本位（任务书所述“版本位三处 2.6.0、CHANGELOG 就绪”在发前已核）。

## 结论

claw-obs v2.6.0 发布完成：main / tag / GH Release / latest / CI build+test+publish 全链路实证一致；Release notes 已按 CHANGELOG 2.6.0 落库。两项非阻塞：Release 自动生成 notes 的竞态（已用 edit 纠正）、发布物无 `files` 白名单（既有问题，建议下一版收口）。
