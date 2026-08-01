# Task: claw-obs v2.0.0 CODE Stage

**From**: Friday (A)
**To**: Jarvis (B)
**Date**: 2026-08-01
**Priority**: High
**PipelineId**: v2.0.0
**Project**: claw-obs
**Version**: v2.0.0
**Stage**: CODE
**SubStage**: implementation

---

## Background

claw-obs v2.0.0 目标：实现 Capability Layer，将 7 个内部组件封装为统一的 ObservationCapability 接口。

PLAN Stage 已完成，设计文档：
- PRD: `docs/design/PRD_v2.0.0.md`
- 架构设计: `docs/design/v2.0.0-architecture.md`
- 详细设计: `docs/design/v2.0.0-detailed.md`

Design Review Gate 已通过：
- `docs/substage/design-review-gate-v2.0.0.md`

---

## Development Scope

### Sprint 1: Interface + Implementation

| Task | File | Description |
|------|------|-------------|
| T1 | `src/capability/types.ts` | 定义 IObservationCapability 接口 |
| T2 | `src/capability/observation-capability.ts` | 实现 ObservationCapability 类 |
| T3 | `src/capability/index.ts` | Barrel exports |
| T4 | `src/index.ts` | 更新公共 API，添加 capability 导出 |

### Sprint 2: Tests

| Task | File | Description |
|------|------|-------------|
| T5 | `tests/capability/observation-capability.test.ts` | Capability 单元测试 |
| T6 | `tests/capability/contract.test.ts` | 接口契约测试 |

### Sprint 3: Integration

| Task | Description |
|------|-------------|
| T8 | 更新 `package.json` version → 2.0.0 |
| T9 | 更新 `CHANGELOG.md` |

---

## Action Items from Design Review

1. **添加 dispose() 方法** - 资源清理
2. **补充错误处理** - 内部组件初始化失败处理
3. **验证 TokenCounter.getStats() 存在** - 需检查现有代码

---

## Acceptance Criteria

- [ ] `npm run build` 通过
- [ ] `npm test` 全部通过
- [ ] 所有 6 个开发任务完成
- [ ] CHANGELOG.md 更新
- [ ] 向后兼容：无 Breaking Change

---

## Output

完成后请在 `inbox/inbox-results/` 创建回复文档，包含：
- 完成状态
- 实现细节
- 测试结果
- 发现的问题（如有）

---

## Project Location

`~/workspace/osprojects/claw-obs/`
