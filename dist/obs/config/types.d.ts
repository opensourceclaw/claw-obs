/**
 * Config Types
 * v1.3.0
 */
import type { AlertRule } from "../alerting/types.js";
/**
 * History config
 */
export interface HistoryConfig {
    storageType: "memory" | "file";
    filePath?: string;
    retentionDays: number;
    maxEntries?: number;
}
/**
 * Suppression rule config
 */
export interface SuppressionRuleConfig {
    ruleId: string;
    duration: number;
    reason?: string;
    enabled?: boolean;
}
/**
 * Alert config
 */
export interface AlertConfig {
    history: HistoryConfig;
    rules: AlertRule[];
    suppressions: SuppressionRuleConfig[];
    defaultCooldown: number;
}
/**
 * Prometheus exporter config
 */
export interface PrometheusExporterConfig {
    enabled: boolean;
    port: number;
    path: string;
    prefix?: string;
}
/**
 * JSON exporter config
 */
export interface JsonExporterConfig {
    enabled: boolean;
    path?: string;
    prettyPrint?: boolean;
}
/**
 * Exporters config
 */
export interface ExportersConfig {
    prometheus?: PrometheusExporterConfig;
    json?: JsonExporterConfig;
}
/**
 * Retention config
 */
export interface RetentionConfig {
    metricRetentionDays: number;
    alertRetentionDays: number;
    cleanupIntervalMs: number;
}
/**
 * Full config
 */
export interface ObsConfig {
    version: string;
    alerting: AlertConfig;
    exporters: ExportersConfig;
    retention: RetentionConfig;
}
/**
 * Validation error
 */
export interface ValidationError {
    path: string;
    message: string;
    value?: unknown;
}
/**
 * Validation result
 */
export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
    warnings?: ValidationError[];
}
