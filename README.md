# claw-obs

**OpenClaw Observability Platform** — Tracing, Metrics, KV-cache Monitoring, Anomaly Detection

## Features

- **EventBus** — Pub/Sub event bus for decoupled communication
- **AgentTracer** — Trace/Span tracing with attributes and events
- **TokenCounter** — Prompt/Completion token statistics
- **CostTracker** — Multi-model pricing, per-model cost tracking
- **KVCacheMonitor** — Snapshot, average hit rate, degradation detection, layer utilization
- **LatencyTracker** — p50/p95/p99 latency statistics
- **AnomalyDetector** — Token spike detection, latency anomaly detection

## Installation

```bash
npm install claw-obs
```

## Usage

```typescript
import { EventBus, AgentTracer, KVCacheMonitor } from 'claw-obs';

const eventBus = new EventBus();
const tracer = new AgentTracer(eventBus);
const kvMonitor = new KVCacheMonitor();

// Start trace
const trace = tracer.startTrace('agent-task', { agent: 'main' });

// Track KV-cache
kvMonitor.recordHit('layer-0');
kvMonitor.recordMiss('layer-1');
console.log(kvMonitor.getAverageHitRate());
```

## API

### EventBus
- `subscribe(event, handler)` — Subscribe to event
- `publish(event, payload)` — Publish event

### AgentTracer
- `startTrace(name, attributes)` — Start new trace
- `endTrace(traceId)` — End trace
- `addEvent(traceId, name, attributes)` — Add event to trace

### KVCacheMonitor
- `recordHit(layer)` — Record cache hit
- `recordMiss(layer)` — Record cache miss
- `getAverageHitRate()` — Get average hit rate
- `detectDegradation()` — Detect cache degradation

## License

MIT
