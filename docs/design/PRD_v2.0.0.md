# claw-obs v2.0.0 PRD — Capability Layer 迁移

**Author**: Jarvis (B)
**Date**: 2026-08-01
**Status**: PLAN Stage
**Version**: 2.0.0

---

## 1. 背景

claw-obs 当前 v1.3.0 是一个独立的 NPM 包，提供 OpenClaw 生态的可观测性功能。根据 OpenClaw Capability Layer 迁移计划，claw-obs 作为最简单的项目被选为首次迁移目标（P1）。

## 2. 目标

将 claw-obs 从独立 NPM 包迁移为 OpenClaw Capability Layer 的 **IObservationCapability** 实现，使 OpenClaw Runtime 可以直接通过 capability 接口使用观测功能。

## 3. 功能范围

### 3.1 IObservationCapability 接口定义

```typescript
interface IObservationCapability {
  readonly name: "observation";
  readonly version: string;
  
  // Core operations
  observe(): void;                    // Start observation
  collectMetrics(): MetricPoint[];    // Collect metrics
  detectAnomalies(): AnomalyEvent[];  // Detect anomalies
}
```

### 3.2 需要迁移的模块

| 模块 | v1.3.0 导出 | v2.0.0 Capability |
|------|-----------|-------------------|
| Tracing | `AgentTracer` | `observe()` — span/trace 管理 |
| Metrics | `TokenCounter`, `CostTracker`, `KVCacheMonitor`, `LatencyTracker` | `collectMetrics()` — 统一指标收集 |
| Anomaly | `AnomalyDetector` | `detectAnomalies()` — 异常检测 |
| Alerting | `AlertManager`, `AlertRuleEngine`, Notifiers | 保留为内部实现 |
| Exporters | `MetricsExporter`, `PrometheusExporter`, `JsonExporter` | 保留为内部实现 |
| Config | `ConfigLoader` | 保留为内部实现 |
| Retention | `RetentionManager` | 保留为内部实现 |

### 3.3 非迁移范围

- Alerting（告警）— 保留为内部实现，不做 Capability 化
- Config/Exporters/Retention — 基础设施，不做 Capability 化
- CLI 接口 — 不涉及

## 4. 向后兼容策略

- v2.0.0 保持所有 v1.3.0 公共 API 不变
- 新增 `ObservationCapability` 类作为 capability 包装器
- `src/index.ts` 同时导出旧 API 和新 capability

## 5. 验收标准

- [ ] `IObservationCapability` 接口定义完成
- [ ] `ObservationCapability` 类实现 `IObservationCapability`
- [ ] 所有现有公共 API 保持向后兼容
- [ ] `npm run build` 通过
- [ ] `npm test` 通过（含新增 capability 测试）
- [ ] Capability 可被 OpenClaw Runtime 注册和调用

## 6. 依赖

- OpenClaw Runtime Capability Layer（由 claw-cog 定义接口标准）
- 目标 OpenClaw 版本: v8.3.2+
