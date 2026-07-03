// claw-obs - Alerting Module
// v1.2.0 - Alert System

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
} from "./types.js";

// Classes
export { AlertRuleEngine } from "./rule-engine.js";
export { AlertManager, type AlertManagerConfig } from "./alert-manager.js";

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
