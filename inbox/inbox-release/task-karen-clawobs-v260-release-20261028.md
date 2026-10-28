# 发布任务:claw-obs v2.6.0(tag + GH Release + npm publish)

**Project**: claw-obs
**From**: Friday (ArchitectAgent) → **Executor**: Karen (ReleaseAgent)
**Date**: 2026-10-28 ｜ **授权**: Peter 2026-10-28 21:14 当面指示
**已满足前置**: 代码收口 `aae8e7f`(Edith ACCEPTED-WITH-FINDINGS + F1 复验 PASS,回执均入库);版本位三处 2.6.0;CHANGELOG 就绪;全量 98 passed / 0 failed。

## 发布动作

1. **验证**:tag 前 `npm test` 全量绿(98 passed / 0 failed;失败即撤回不硬发)
2. **tag** `v2.6.0` → main 最新(`aae8e7f` 或其后)
3. **GH Release**:title 按家族规范 `claw-obs v2.6.0`;notes 取 CHANGELOG `[2.6.0]` 段(明写:检测只报不杀、fail-safe 宁漏不误报、事件流为本地 additive、devclaw ledger 接线归后续跨仓单)
4. **npm publish**:`@opensourceclaw/claw-obs@2.6.0` → GitHub Packages(publishConfig 已指向 npm.pkg.github.com)

## 边界

- 不改代码;发布流失败如实留痕回报,不重写 tag
- 回执投 `inbox/inbox-release/`

## 版本性质(供 notes)

- Stall Detector:三判据滑动窗口,畸形窗口为连续性断点(宁漏不误报),纯函数只报不杀
- Budget Surface:token/wall-clock/cost 三可选维度,未声明不设限不造数,超限事件不含终止副作用
- 事件流:`.claw-obs/process-events.jsonl` 本地 additive 采集器,空批次不建文件
