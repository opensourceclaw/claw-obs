/**
 * Exporter Types
 * v1.3.0
 */
/**
 * Metrics data structure
 */
export interface MetricsData {
    timestamp: number;
    tokens: {
        prompt: number;
        completion: number;
        total: number;
        calls: number;
    };
    costs: {
        total: number;
        byModel: Record<string, number>;
    };
    latency: {
        count: number;
        avg: number;
        p50: number;
        p95: number;
        p99: number;
        min: number;
        max: number;
    };
    kvCache: {
        hitRate: number;
        totalTokens: number;
        cacheTokens: number;
    };
    alerts: {
        firing: number;
        resolved: number;
        total: number;
    };
}
/**
 * Base exporter config
 */
export interface ExporterConfigBase {
    enabled: boolean;
    prefix?: string;
}
/**
 * Prometheus exporter config
 */
export interface PrometheusExporterConfig extends ExporterConfigBase {
    port?: number;
    path?: string;
    includeHelp?: boolean;
}
/**
 * JSON exporter config
 */
export interface JsonExporterConfig extends ExporterConfigBase {
    prettyPrint?: boolean;
    includeMetadata?: boolean;
}
