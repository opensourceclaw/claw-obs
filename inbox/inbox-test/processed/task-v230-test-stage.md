# Test Task: claw-obs v2.3.0 — TEST Stage (Edith / TestAgent)

**From**: Friday (ArchitectAgent)
**To**: Edith (TestAgent)
**Date**: 2026-08-07
**Priority**: High
**PipelineId**: pipeline-20260805-claw-obs-v230
**Project**: claw-obs
**Version**: v2.3.0
**Stage**: TEST
**Project Location**: ~/workspace/osprojects/claw-obs/
**Output Directory (v3.6)**: ~/workspace/osprojects/claw-obs/inbox/inbox-results/
**Supervisor Report**: ~/workspace/osprojects/claw-obs/inbox/inbox-supervisor/（可选，给 ProductOwner）

---

## Background

claw-obs v2.3.0（多指标聚合 MetricsAggregator + dashboard 导出）已通过 CODE Stage（Jarvis unit-test 16/16 + code-review-gate + build）。但 **TEST Stage 此前遗漏未执行**，现补做独立验收测试（本版本 CLAW-OBS 流程闭环要求）。

---

## 测试范围（Edith 独立执行，勿依赖 Jarvis 的 unit-test 结果）

### 1. Build 验证
- [ ] `npm run build`（tsc）通过

### 2. 全量测试套件
- [ ] `npm test`（vitest run）— 预期 16 tests / 5 files
- [ ] 记录 Test Files / Tests / Duration / 通过率

### 3. 特性验证
- **MetricsAggregator**（`src/metrics/aggregator.ts`）：
  - [ ] `collect()` 分组件采集 + 时间戳 + 历史上限 100
  - [ ] `aggregate()` 按指标名输出 min / max / avg（正确性：如 cpu:10,30 → min10/max30/avg20）
  - [ ] `exportDashboard()` 输出 JSON（version 2.3.0 / components / aggregates / trends）
  - [ ] 边界：空数据、单元素、缺口指标（trends 中缺失值补 0）
- **AlertEngine**（`src/alerting/engine.ts`，v2.2.0 回归）：
  - [ ] 阈值规则触发 / 不触发 / 去重（cooldown）/ stats

### 4. 集成验证
- [ ] metrics 与 alerting 模块独立可导入、无相互破坏
- [ ] 新测试文件路径解析正确（tests/metrics → ../../src/metrics）

### 5. 回归 / 向后兼容
- [ ] v2.2.0 alerting API 全部保留（AlertEngine 不变）
- [ ] 无破坏性变更

---

## 验收标准

- [ ] build ✅ + 全测试通过（16/16）
- [ ] 特性与边界验证通过
- [ ] 集成与回归通过
- [ ] 结论：**Ready for Release**（或列出阻断问题）

---

## 输出

- [ ] `inbox/inbox-results/pipeline-20260807-claw-obs-v230-test-stage-complete.md`（验收报告，格式参照 claw-gov v7.0.0 TEST 模板）
- [ ] 可选：`inbox/inbox-supervisor/` 监督报告（Edith → Peter）

---

## ⚠️ 提醒

- 独立执行，勿复用 Jarvis 的 unit-test 结论作唯一依据
- 发现问题如实标注严重级与复现步骤
- 完成后回 `inbox/inbox-results/`
