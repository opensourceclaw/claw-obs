"use strict";
/**
 * JSON Exporter
 * v1.3.0 - JSON format output
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonExporter = void 0;
const base_exporter_js_1 = require("./base-exporter.js");
/**
 * JSON Exporter
 * Exports metrics in JSON format
 */
class JsonExporter extends base_exporter_js_1.BaseExporter {
    prettyPrint;
    includeMetadata;
    constructor(config = {}) {
        super({ prefix: config.prefix });
        this.prettyPrint = config.prettyPrint ?? false;
        this.includeMetadata = config.includeMetadata ?? true;
    }
    /**
     * Export JSON format metrics
     */
    export(data) {
        const output = {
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
    getContentType() {
        return "application/json; charset=utf-8";
    }
}
exports.JsonExporter = JsonExporter;
