/** claw-obs v2.0.0 — OpenClaw Observability Platform */
export { EventBus } from "./obs/core/event_bus";
export { AgentTracer } from "./obs/tracing/agent_tracer";
export { TokenCounter, CostTracker } from "./obs/metrics/token_counter";
export { KVCacheMonitor } from "./obs/metrics/kv_cache_monitor";
export { LatencyTracker, AnomalyDetector } from "./obs/metrics/latency_tracker";

// v2.0.0: Capability Layer
export { ObservationCapability } from "./capability/index";
export type {
  IObservationCapability,
  ObserveContext, ObserveResult,
  MetricsFilter, MetricsResult,
  AnomalyResult,
} from "./capability/index";

// Alerting (v1.2.0)
export { AlertRuleEngine, AlertManager } from "./obs/alerting/index";
export type {
  AlertSeverity,
  AlertMetric,
  AlertOperator,
  AlertCondition,
  AlertRule,
  AlertStatus,
  Alert,
  MetricsSnapshot,
  AlertEvaluation,
  AlertStats,
  AlertManagerConfig,
} from "./obs/alerting/index";

// v1.3.0 History & Suppression
export { AlertHistoryStorage, AlertSuppression } from "./obs/alerting/index";
export type {
  AlertHistoryEntry,
  HistoryStorageConfig,
  AlertHistoryFilter,
  AlertHistoryStats,
  SuppressionRule,
  SuppressionOptions,
  SuppressionResult,
} from "./obs/alerting/index";

// Exporters (v1.3.0)
export { MetricsExporter, PrometheusExporter, JsonExporter } from "./obs/exporters/index";
export type {
  MetricsData,
  PrometheusExporterConfig as PrometheusConfig,
  JsonExporterConfig as JsonConfig,
} from "./obs/exporters/index";

// Config (v1.3.0)
export { ConfigLoader, ConfigValidationError } from "./obs/config/index";
export type {
  ObsConfig,
  AlertConfig,
  ExportersConfig,
  RetentionConfig,
  ValidationError,
  ValidationResult,
} from "./obs/config/index";

// Retention (v1.3.0)
export { RetentionManager } from "./obs/retention/index";
export type {
  RetentionPolicy,
  CleanupResult,
  RetentionStats,
} from "./obs/retention/index";

export type {
  Span, SpanKind, SpanStatus, Trace, TraceContext, TimedEvent,
  MetricPoint, KVSnapshot, AnomalyEvent,
} from "./obs/models";