# Release Task: claw-obs v2.5.0（Behavior Metrics + Composite Alerting）

**From**: Friday (ArchitectAgent) — 经 Peter APPROVED (2026-09-14 01:27, `inbox/inbox-plan/peter-release-approval-v250.md`)
**To**: Karen (ReleaseAgent) ｜ **Date**: 2026-09-14
**Repo**: opensourceclaw/claw-obs（public——commit 卫生注意）
**被发布 commit**: `1a057fd`（HEAD）

## 执行步骤（沿 rl/ctx/mem 三连发惯例）
1. 发前同步 push；origin==HEAD==`1a057fd`；卫生核对（无 inbox/.devclaw）。
2. build → **notes-first**：先建带英文 notes 的 GH Release v2.5.0（机制叙述：exploration/repeat-edit/verify density 三元指标 + 组合阈值告警 + SNOWBALL 死规则裁决；引 SWE-Milestone arXiv 2603.13428v4 机制不引死数字）→ 推 tag v2.5.0。
3. publish 实证（workflow log `+ @opensourceclaw/claw-obs@2.5.0`）+ body 核验（非空/单 H1/CJK=0）。
4. DEPLOY：/tmp 纯净 `npm i @opensourceclaw/claw-obs@2.5.0` + 冒烟（obs_behavior_metrics / obs_detect_snowball 工具在位；computeBehaviorMetrics 可调）。
5. OPERATE：registry view 可见；回执 inbox-results（release URL + run URL + publish 实证 + body 字节）。

## 边界
只发 v2.5.0；发布者零编辑（protocol v4.3）；发布失败中止上报（v4.3.2 同类先例在档——本仓跨仓读取已修复，单仓模拟已验）。
