# claw-obs v2.0.0 Detailed Design

**PipelineId**: v2.0.0
**Project**: claw-obs
**Stage**: CODE (SubStage: detailed-design)
**Date**: 2026-08-01

---

## 1. Overview

**Goal**: 实现 Capability Layer，将 claw-obs 7 个内部组件封装为统一的 ObservationCapability 接口

**Version**: 2.0.0
**Type**: Capability Layer Migration

---

## 2. Interface Definition

### 2.1 IObservationCapability

```typescript
// src/capability/types.ts
export interface IObservationCapability {
  readonly name: "observation";
  readonly version: string;
  
  /** 启动观测会话 */
  observe(context?: TraceContext): void;
  
  /** 收集当前所有指标 */
  collectMetrics(filter?: MetricFilter): MetricPoint[];
  
  /** 检测异常事件 */
  detectAnomalies(threshold?: AnomalyThreshold): AnomalyEvent[];
}
```

### 2.2 Supporting Types

```typescript
export interface MetricFilter {
  names?: string[];
  labels?: Record<string, string>;
  timeRange?: { start: number; end: number };
}

export interface AnomalyThreshold {
  tokenSpikeRatio?: number;  // default: 2.0
  latencyP99Ms?: number;    // default: 5000
  severity?: "low" | "medium" | "high" | "critical";
}
```

---

## 3. Implementation

### 3.1 File Structure

```
src/capability/
├── types.ts                      # IObservationCapability, MetricFilter, AnomalyThreshold
├── observation-capability.ts     # ObservationCapability 实现
└── index.ts                     # Barrel exports
```

### 3.2 ObservationCapability Class

```typescript
export class ObservationCapability implements IObservationCapability {
  readonly name = "observation" as const;
  readonly version = "2.0.0";
  
  private bus: EventBus;
  private tracer: AgentTracer;
  private tokenCounter: TokenCounter;
  private costTracker: CostTracker;
  private kvMonitor: KVCacheMonitor;
  private latencyTracker: LatencyTracker;
  private anomalyDetector: AnomalyDetector;
  
  constructor(config?: Partial<ObsConfig>) {
    this.bus = new EventBus();
    this.tracer = new AgentTracer();
    this.tokenCounter = new TokenCounter();
    this.costTracker = new CostTracker();
    this.kvMonitor = new KVCacheMonitor();
    this.latencyTracker = new LatencyTracker();
    this.anomalyDetector = new AnomalyDetector();
  }
  
  observe(context?: TraceContext): void {
    this.tracer.startTrace(context);
  }
  
  collectMetrics(filter?: MetricFilter): MetricPoint[] {
    // Aggregate metrics from all trackers
    const points: MetricPoint[] = [];
    
    // Token metrics
    const tokenStats = this.tokenCounter.getStats();
    points.push(
      { name: "tokens.prompt", type: "counter", value: tokenStats.promptTokens, timestamp: Date.now(), labels: {} },
      { name: "tokens.completion", type: "counter", value: tokenStats.completionTokens, timestamp: Date.now(), labels: {} },
    );
    
    // Cost metrics
    const cost = this.costTracker.getTotalCost();
    points.push(
      { name: "cost.total", type: "counter", value: cost, timestamp: Date.now(), labels: {} },
    );
    
    // KV-Cache metrics
    const kv = this.kvMonitor.getLatestSnapshot();
    if (kv) {
      points.push(
        { name: "kv_cache.hit_rate", type: "gauge", value: kv.hitRate, timestamp: kv.timestamp, labels: {} },
        { name: "kv_cache.total_tokens", type: "gauge", value: kv.totalTokens, timestamp: kv.timestamp, labels: {} },
      );
    }
    
    // Latency metrics
    const latStats = this.latencyTracker.getStats();
    points.push(
      { name: "latency.p50_ms", type: "gauge", value: latStats.p50, timestamp: Date.now(), labels: {} },
      { name: "latency.p95_ms", type: "gauge", value: latStats.p95, timestamp: Date.now(), labels: {} },
      { name: "latency.p99_ms", type: "gauge", value: latStats.p99, timestamp: Date.now(), labels: {} },
    );
    
    // Apply filter
    if (filter) {
      return points.filter(p => {
        if (filter.names && !filter.names.includes(p.name)) return false;
        if (filter.labels) {
          for (const [k, v] of Object.entries(filter.labels)) {
            if (p.labels[k] !== v) return false;
          }
        }
        return true;
      });
    }
    return points;
  }
  
  detectAnomalies(threshold?: AnomalyThreshold): AnomalyEvent[] {
    return this.anomalyDetector.detect({
      tokenSpikeRatio: threshold?.tokenSpikeRatio ?? 2.0,
      latencyP99Ms: threshold?.latencyP99Ms ?? 5000,
    });
  }
}
```

---

## 4. API Updates

### 4.1 src/index.ts

```typescript
// v1.3.0 API (保持兼容)
export { EventBus } from "./obs/core/event_bus";
export { AgentTracer } from "./obs/tracing/agent_tracer";
// ... 所有现有导出保持不变 ...

// v2.0.0: Capability Layer
export { ObservationCapability } from "./capability/index";
export type { IObservationCapability, MetricFilter, AnomalyThreshold } from "./capability/index";
```

---

## 5. Development Tasks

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

## 6. Backward Compatibility

- 所有 v1.3.0 公共 API 保持不变
- 新增导出不破坏现有用户升级路径
- Breaking change: 无

---

## 7. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| OpenClaw Capability 接口标准未定 | ObservationCapability 可能需要重构 | 保持接口最小化 (3 方法) |
| TokenCounter 等类缺少 getStats() 方法 | collectMetrics() 无法工作 | Sprint 1 中添加适配方法 |
