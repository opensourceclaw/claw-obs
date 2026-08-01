# Changelog

All notable changes to this project will be documented in this file.

## [2.0.0] - 2026-08-01

### Added
- **Capability Layer** — `IObservationCapability` interface for OpenClaw Runtime
  - `observe()` — Observation session with distributed tracing
  - `collectMetrics()` — Unified metrics (tokens, cost, KV-cache, latency)
  - `detectAnomalies()` — Token spike + latency anomaly detection
  - `dispose()` — Resource cleanup
- **ObservationCapability** class wrapping 7 internal components

### Changed
- All v1.3.0 public API remains backward-compatible

## [1.3.0] - 2026-07-03

### Added
- **Alert History Storage** - Persistent storage for alert history
  - Memory and file storage modes
  - Batch write optimization
  - Query by rule, severity, status, time range
  - TTL cleanup support
- **Metrics Exporters** - Export metrics in multiple formats
  - `PrometheusExporter` - Prometheus text format with help text
  - `JsonExporter` - JSON format with optional pretty print
  - `MetricsExporter` manager for multiple exporters
- **Config Loader** - YAML/JSON configuration support
  - Load from file with validation
  - Hot reload via file watching
  - Environment variable support
  - `ConfigValidationError` for detailed error reporting
- **Retention Manager** - TTL-based data cleanup
  - Automatic cleanup with configurable interval
  - Callback-based cleanup for metrics and alerts
  - Statistics tracking
- **Alert Suppression** - Alert silencing management
  - Time-based suppression rules
  - Enable/disable suppression
  - Auto-expiration and cleanup

### Changed
- Updated version to 1.3.0
- Added js-yaml dependency for YAML config support
- Enhanced module exports in main index.ts

## [1.2.0] - 2026-07-03

### Added
- **Alerting System** - Complete alerting system for metrics monitoring
  - `AlertRuleEngine` - Rule evaluation engine
  - `AlertManager` - Core alert management class
  - `EmailNotifier` - Email notification support
  - `SlackNotifier` - Slack notification support
  - `WebhookNotifier` - Generic webhook notification support
- **Composite Conditions** - Support for AND/OR conditions
- **Rate-based Alerts** - Detect metric rate changes (basic support, marked as experimental)

### Changed
- Updated version to 1.2.0
- Enhanced README with alerting documentation

### Known Issues
- Rate-based alert calculation needs refinement - tests are skipped in this release

## [1.1.1] - 2026-06-27

### Added
- RSI integration improvements

## [1.1.0] - 2026-Q3

### Added
- RSI (Reflexive Self-Improvement) support

## [1.0.0] - 2026-Q2

### Added
- Production ready release
- EventBus - Pub/Sub event bus
- AgentTracer - Trace/Span tracking
- TokenCounter - Token statistics
- CostTracker - Cost tracking
- KVCacheMonitor - Cache monitoring
- LatencyTracker - Latency statistics
- AnomalyDetector - Anomaly detection
