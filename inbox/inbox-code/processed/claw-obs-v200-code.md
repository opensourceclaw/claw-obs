# Task: claw-obs v2.0.0 CODE Stage

**From**: Friday
**To**: Jarvis
**Date**: 2026-08-01
**Priority**: High
**PipelineId**: v2.0.0
**Project**: claw-obs
**Version**: 2.0.0

---

## Background

PLAN Stage 已完成，产出：
- PRD: `docs/design/PRD_v2.0.0.md`
- 架构设计: `docs/design/v2.0.0-architecture.md`
- 详细设计: `docs/design/v2.0.0-detailed.md`

## CODE Stage Task

根据详细设计，实现 IObservationCapability 接口：

### Sprint 1: 接口定义 + 实现

1. **创建 `src/capability/observation-capability.ts`**
   - 实现 IObservationCapability 接口
   - 封装现有 7 个内部组件

2. **创建 `src/capability/types.ts`**
   - 定义 IObservationCapability 接口
   - 定义相关类型

3. **创建 `src/capability/index.ts`**
   - 导出 Capability

4. **更新 `src/index.ts`**
   - 导出新 Capability

### 实现要点

```typescript
interface IObservationCapability {
  observe(context?: ObserveContext): Promise<ObserveResult>;
  collectMetrics(filter?: MetricsFilter): Promise<MetricsResult>;
  detectAnomalies(threshold?: number): Promise<AnomalyResult>;
}
```

### 验收标准

- [ ] npm run build 通过
- [ ] npm test 通过
- [ ] 向后兼容 v1.3.0 API

## 项目位置

`~/workspace/osprojects/claw-obs/`

## 输出

完成后在 `inbox/inbox-results/` 创建完成报告。
