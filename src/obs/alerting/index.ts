// claw-obs - Alerting Module
// v1.3.0 - Alert System with History and Suppression

// Types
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
  // v1.2.0+ Advanced
  LogicalOperator,
  CompositeCondition,
  RateCondition,
  MetricsHistory,
  // v1.3.0 History
  AlertHistoryEntry,
  HistoryStorageConfig,
  AlertHistoryFilter,
  AlertHistoryStats,
} from "./types.js";

// Classes
export { AlertRuleEngine } from "./rule-engine.js";
export { AlertManager, type AlertManagerConfig } from "./alert-manager.js";

// v1.3.0 History Storage
export { AlertHistoryStorage } from "./history-storage.js";

// v1.3.0 Suppression
export { AlertSuppression, type SuppressionRule, type SuppressionOptions, type SuppressionResult } from "./suppression.js";

// Notifiers
export {
  type Notifier,
  type NotifierResult,
  type EmailNotifierConfig,
  type SlackNotifierConfig,
  type WebhookNotifierConfig
} from "./notifiers.js";
export { EmailNotifier } from "./email-notifier.js";
export { SlackNotifier } from "./slack-notifier.js";
export { WebhookNotifier } from "./webhook-notifier.js";
