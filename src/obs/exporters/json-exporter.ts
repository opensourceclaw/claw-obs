/**
 * JSON Exporter
 * v1.3.0 - JSON format output
 */

import { BaseExporter } from "./base-exporter.js";
import type { MetricsData, JsonExporterConfig } from "./types.js";

/**
 * JSON Exporter
 * Exports metrics in JSON format
 */
export class JsonExporter extends BaseExporter {
  private prettyPrint: boolean;
  private includeMetadata: boolean;

  constructor(config: Partial<JsonExporterConfig> = {}) {
    super({ prefix: config.prefix });
    this.prettyPrint = config.prettyPrint ?? false;
    this.includeMetadata = config.includeMetadata ?? true;
  }

  /**
   * Export JSON format metrics
   */
  export(data: MetricsData): string {
    const output: Record<string, unknown> = {
      timestamp: data.timestamp,
      metrics: {
        tokens: {
          prompt: data.tokens.prompt,
          completion: data.tokens.completion,
          total: data.tokens.total,
          calls: data.tokens.calls,
        },
        costs: {
          total: data.costs.total,
          byModel: data.costs.byModel,
        },
        latency: {
          avg: data.latency.avg,
          p50: data.latency.p50,
          p95: data.latency.p95,
          p99: data.latency.p99,
          min: data.latency.min,
          max: data.latency.max,
          count: data.latency.count,
        },
        kvCache: {
          hitRate: data.kvCache.hitRate,
          totalTokens: data.kvCache.totalTokens,
          cacheTokens: data.kvCache.cacheTokens,
        },
        alerts: {
          firing: data.alerts.firing,
          resolved: data.alerts.resolved,
          total: data.alerts.total,
        },
      },
    };

    if (this.includeMetadata) {
      output.metadata = {
        exporter: "json",
        version: "1.3.0",
        prefix: this.prefix,
        generatedAt: Date.now(),
      };
    }

    return JSON.stringify(output, null, this.prettyPrint ? 2 : 0);
  }

  getContentType(): string {
    return "application/json; charset=utf-8";
  }
}