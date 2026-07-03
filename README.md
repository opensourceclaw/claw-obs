# claw-obs

**OpenClaw Observability Platform** — Tracing, Metrics, KV-cache Monitoring, Anomaly Detection

[![Version](https://img.shields.io/badge/Version-1.3.0-blue)](https://github.com/opensourceclaw/claw-obs/releases)

## Features

- **EventBus** — Pub/Sub event bus for decoupled communication
- **AgentTracer** — Trace/Span tracing with attributes and events
- **TokenCounter** — Prompt/Completion token statistics
- **CostTracker** — Multi-model pricing, per-model cost tracking
- **KVCacheMonitor** — Snapshot, average hit rate, degradation detection, layer utilization
- **LatencyTracker** — p50/p95/p99 latency statistics
- **AnomalyDetector** — Token spike detection, latency anomaly detection

### Alerting System (v1.2.0+)

- **AlertRuleEngine** — Rule evaluation engine for metrics thresholds
- **AlertManager** — Core class for managing alerts
- **EmailNotifier** — Send alerts via email
- **SlackNotifier** — Send alerts to Slack channels
- **WebhookNotifier** — Send alerts to generic HTTP endpoints

### History & Export (v1.3.0+)

- **AlertHistoryStorage** — Persistent alert history (memory/file)
- **AlertSuppression** — Alert silencing and suppression rules
- **PrometheusExporter** — Prometheus text format metrics export
- **JsonExporter** — JSON format metrics export
- **ConfigLoader** — YAML/JSON configuration with hot reload
- **RetentionManager** — TTL-based data cleanup

## Installation

```bash
npm install claw-obs
```

## Usage

### Basic Observability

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

### Alerting (v1.2.0+)

```typescript
import { AlertManager, AlertRuleEngine } from 'claw-obs';

// Create alert manager
const manager = new AlertManager();

// Add a rule
const rule = AlertRuleEngine.createRule(
  'high-latency',
  'High Latency Alert',
  'latency',
  'gt',
  1000,
  'high'
);
manager.addRule(rule);

// Check metrics and get alerts
const snapshot = {
  timestamp: Date.now(),
  metrics: {
    latency: { p50: 200, p95: 1500, p99: 2000 },
  }
};
const alerts = manager.check(snapshot);
console.log(alerts);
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

### AlertManager (v1.2.0+)
- `addRule(rule)` — Add alert rule
- `check(snapshot)` — Check metrics and generate alerts
- `getActiveAlerts()` — Get firing alerts
- `resolveAlert(alertId)` — Resolve an alert
- `getStats()` — Get alert statistics

### Notifiers (v1.2.0+)
- `EmailNotifier` — Email notification
- `SlackNotifier` — Slack notification
- `WebhookNotifier` — Generic webhook notification

## Version History

| Version | Date | Features |
|---------|------|----------|
| 1.3.0 | 2026-07-03 | History Storage, Metrics Exporters, Config Loader, Retention Manager, Alert Suppression |
| 1.2.0 | 2026-07-03 | Alerting System (Rule Engine, Notifications) |
| 1.1.1 | 2026-06-27 | RSI Integration |
| 1.0.0 | 2026-Q2 | Production Ready |

## License

MIT
