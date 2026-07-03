// claw-obs - Alerting Types
// v1.2.0 - Alert System

/**
 * Alert severity levels
 */
export type AlertSeverity = "critical" | "high" | "medium" | "low";

/**
 * Metric types for alert conditions
 */
export type AlertMetric = 
  | "latency" 
  | "tokens" 
  | "cost" 
  | "error_rate" 
  | "cache_hit_rate"
  | "custom";

/**
 * Comparison operators
 */
export type AlertOperator = "gt" | "lt" | "eq" | "gte" | "lte";

/**
 * Alert condition definition
 */
export interface AlertCondition {
  metric: AlertMetric;
  operator: AlertOperator;
  threshold: number;
  window: number; // time window in milliseconds
}

/**
 * Logical operators for composite conditions
 */
export type LogicalOperator = "AND" | "OR";

/**
 * Composite condition (for advanced alerts)
 */
export interface CompositeCondition {
  operator: LogicalOperator;
  conditions: AlertCondition[];
  threshold?: number; // For AND: min conditions to match; For OR: not used
}

/**
 * Rate-based alert configuration
 * @experimental - Rate calculation is subject to refinement
 */
export interface RateCondition {
  metric: AlertMetric;
  changeType: "increase" | "decrease";
  thresholdPercent: number; // e.g., 50 = 50%
  window: number; // time window in milliseconds
}

/**
 * Alert rule configuration
 */
export interface AlertRule {
  id: string;
  name: string;
  description?: string;
  /** Standard condition (required unless composite or rate condition is used) */
  condition?: AlertCondition;
  /** Composite conditions (v1.2.0+) */
  compositeCondition?: CompositeCondition;
  /** Rate-based alert (v1.2.0+) */
  rateCondition?: RateCondition;
  severity: AlertSeverity;
  enabled: boolean;
  cooldown: number; // minimum time between alerts (ms)
  tags?: Record<string, string>;
}

/**
 * Alert status
 */
export type AlertStatus = "firing" | "resolved" | "pending";

/**
 * Alert instance
 */
export interface Alert {
  id: string;
  ruleId: string;
  ruleName: string;
  status: AlertStatus;
  severity: AlertSeverity;
  value: number;
  threshold: number;
  condition: AlertCondition;
  startedAt: number;
  resolvedAt?: number;
  labels?: Record<string, string>;
}

/**
 * Metrics snapshot for alert checking
 */
export interface MetricsSnapshot {
  timestamp: number;
  metrics: {
    latency?: {
      p50?: number;
      p95?: number;
      p99?: number;
      max?: number;
    };
    tokens?: {
      prompt?: number;
      completion?: number;
      total?: number;
    };
    cost?: number;
    error_rate?: number;
    cache_hit_rate?: number;
    custom?: Record<string, number>;
  };
}

/**
 * Alert rule evaluation result
 */
export interface AlertEvaluation {
  ruleId: string;
  triggered: boolean;
  value?: number;
  threshold?: number;
  /** For composite conditions: which sub-conditions matched */
  matchedConditions?: number[];
  /** For rate conditions: the percentage change */
  changePercent?: number;
  timestamp: number;
}

/**
 * Historical metrics for rate comparison
 */
export interface MetricsHistory {
  timestamp: number;
  value: number;
}

/**
 * Alert statistics
 */
export interface AlertStats {
  totalAlerts: number;
  firing: number;
  resolved: number;
  bySeverity: Record<AlertSeverity, number>;
}

// ──────────────────────────────────────────────────────────
// v1.3.0: Alert History Types
// ──────────────────────────────────────────────────────────

/**
 * Alert history entry
 * Extends Alert with persistence fields
 */
export interface AlertHistoryEntry extends Alert {
  /** Record creation time */
  createdAt: number;
  /** Last update time */
  updatedAt: number;
  /** Alert duration (ms) */
  duration?: number;
  /** Alert message */
  message?: string;
  /** Suppressed status */
  suppressed?: boolean;
  /** Suppression reason */
  suppressionReason?: string;
}

/**
 * Alert history storage configuration
 */
export interface HistoryStorageConfig {
  /** Storage type: "memory" | "file" */
  storageType: "memory" | "file";
  /** File path (for file type) */
  filePath?: string;
  /** Max memory entries */
  maxMemoryEntries?: number;
  /** Batch write interval (ms) */
  batchWriteInterval?: number;
  /** Auto persist */
  autoPersist?: boolean;
}

/**
 * Alert history filter
 */
export interface AlertHistoryFilter {
  /** Start time */
  startTime?: number;
  /** End time */
  endTime?: number;
  /** Status filter */
  status?: AlertStatus[];
  /** Severity filter */
  severity?: AlertSeverity[];
  /** Rule ID filter */
  ruleId?: string;
  /** Result limit */
  limit?: number;
  /** Sort order */
  order?: "asc" | "desc";
}

/**
 * Alert history statistics
 */
export interface AlertHistoryStats {
  /** Total entries */
  total: number;
  /** By status */
  byStatus: Record<AlertStatus, number>;
  /** By severity */
  bySeverity: Record<AlertSeverity, number>;
  /** By rule */
  byRule: Record<string, number>;
  /** Time range */
  oldestEntry?: number;
  newestEntry?: number;
}
