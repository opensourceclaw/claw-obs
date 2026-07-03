# Changelog

All notable changes to this project will be documented in this file.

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
