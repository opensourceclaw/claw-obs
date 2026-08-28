# Task: claw-obs v2.3.0 — Complete Rebase, Gates & Release

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-07
**Priority**: High
**PipelineId**: pipeline-20260805-claw-obs-v230
**Project**: claw-obs
**Version**: v2.3.0
**Stage**: CODE → RELEASE
**Project Location**: ~/workspace/osprojects/claw-obs/
**Output Directory (v3.6)**: ~/workspace/osprojects/claw-obs/inbox/inbox-results/

---

## Background

claw-obs v2.3.0（多指标聚合与 dashboard 导出）当前 git 历史处于**半完成 rebase 状态**（interactive rebase 中断在 `3963a16`，且指向错误的 lineage），v2.3.0 的 design-review-gate 缺失，发布未完成。

用户要求：让 git 历史干净且包含 v2.3.0 实现 → 补齐 design-review-gate → 推进 code-review-gate → release-gate 完成发布。

---

## 任务范围（Jarvis 负责执行）

### 1. 完成 rebase / 修正历史（干净线性历史，含 v2.3.0 实现）

**关键注记（重要）**：当前中断的 rebase 指向错误 lineage（试图重放旧 v2.0.x→v2.1.0 杂乱历史）。正确基线见下。Jarvis 必须先核对现状再动手。

- [ ] 中止错误 rebase（如存在）：`git rebase --abort`
- [ ] 确认干净基线谱系：`b5437f1 (Initial commit) → 2685eb5 (v2.2.0 PLAN) → 6dc2d96 (v2.2.0 feat) → 094d23b (v2.3.0 PLAN)`
- [ ] 将 `main` 置为上述干净基线 HEAD（先建备份分支防丢数据）
- [ ] 恢复/提交 v2.3.0 实现（若工作区文件丢失需重建）：
  - `src/metrics/aggregator.ts`（MetricsAggregator：collect / aggregate min·max·avg / exportDashboard + trends，历史上限 100）
  - `tests/metrics/aggregator_1.test.ts`、`aggregator_2.test.ts`（import 无 `.js` 后缀，路径 `../../src/metrics/aggregator`）
  - `package.json`（version 2.3.0，scripts: build=tsc, test=vitest run）
  - `tsconfig.json`（缺失会导致 `tsc` 失败；参考旧 history 配置：ES2022/CommonJS/node/strict，include src/**，exclude tests）
  - `.gitignore`（node_modules/dist/*.DS_Store/coverage）
- [ ] 清理历史：untrack `node_modules`、遗留 `dist/`、`.DS_Store`（`git rm -r --cached`）
- [ ] 按协议移动任务文档：`inbox/inbox-code/task-v230-multi-metrics.md` → `inbox/inbox-code/processed/`
- [ ] 结果文档：`inbox/inbox-results/pipeline-20260805-claw-obs-v230-complete.md`
- [ ] 提交为：`feat: v2.3.0 multi-metrics aggregation + dashboard export`

### 2. 补齐 v2.3.0 design-review-gate（CI 需要）

- [ ] 新建 `.devclaw/design-review-gate-v2.3.0.md`，Status: ✅ PASSED（格式对齐现有 gate 文档；含 gate criteria + design summary）
- [ ] 更新 `.devclaw/pipeline-state-v2.3.0.json`：gates 补全七个字段（plan-approval / design-review / code-review / unit-test / build / test / release-gate）

### 3. 推进 code-review-gate → release-gate 完成发布

- [ ] 新建 `.devclaw/code-review-gate-v2.3.0.md`（PASSED）
- [ ] 新建 `.devclaw/release-gate-v2.3.0.md`（PASSED）
- [ ] pipeline-state → stage RELEASE / status completed / release-gate passed
- [ ] 打 tag `v2.3.0` 于最终 HEAD
- [ ] 更新 README/CHANGELOG 版本（如有且当项目规则要求）

---

## 验收标准（Jarvis 完成后，Friday 验收）

- [ ] `npm run build`（tsc）通过
- [ ] `npm test`（vitest run）通过，16/16
- [ ] `git log --oneline main` 为干净线性谱系，包含 v2.3.0 实现
- [ ] `git status` clean；node_modules/dist/*.DS_Store 均未纳入跟踪
- [ ] `.devclaw/` 含 design-review-gate / code-review-gate / release-gate 三个 v2.3.0 PASSED 文档
- [ ] pipeline-state-v2.3.0.json：stage=RELEASE, status=completed
- [ ] tag `v2.3.0` 存在且指向最终 HEAD

---

## ⚠️ 重要提醒

- ❌ **不要创建 GitHub Release / 推送远端**（除非另行指示）
- ✅ 仅提交到本地分支 + 打本地 tag
- ✅ 动手前先 `git log` / `git status` 核对现状，勿信任推测
- ✅ 结果写入 `inbox/inbox-results/`（v3.5+，勿用废弃的 inbox-friday/）
