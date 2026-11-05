# Release Approval: claw-obs v2.5.0

**From**: Peter (ProductOwner) ｜ **Date**: 2026-09-14 01:27 ｜ **Decision**: **APPROVED**（webchat "确认"，本文件为记录件）

## 批准范围
- claw-obs **v2.5.0**：实现 `f903217`（行为指标+组合告警+阈值修复）→ bump `1a057fd`（4 版本位+一致性断言）→ 跨仓修复 `fb59d2f`（vendored 快照）
- 验收链：Edith 全量验收 PASS 5/5 + bump 聚焦复核 PASS 4/4（含单仓模拟与扰动可红）

## 附带条件
1. Edith 非阻塞建议列入下版：pi_plugin/openclaw_plugin 头注释版本语义统一并纳入一致性断言。
2. Karen 发布沿 notes-first 惯例，全英文 notes。
