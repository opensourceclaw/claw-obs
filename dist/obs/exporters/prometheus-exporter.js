"use strict";
/**
 * Prometheus Exporter
 * v1.3.0 - Prometheus text-based exposition format
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrometheusExporter = void 0;
const base_exporter_js_1 = require("./base-exporter.js");
/**
 * Prometheus Exporter
 * Implements Prometheus text-based exposition format
 */
class PrometheusExporter extends base_exporter_js_1.BaseExporter {
    includeHelp;
    constructor(config = {}) {
        super({ prefix: config.prefix });
        this.includeHelp = config.includeHelp ?? true;
    }
    /**
     * Export Prometheus format metrics
     */
    export(data) {
        const lines = [];
        // Token metrics
        lines.push(this.formatCounter("token_usage_prompt_total", data.tokens.prompt, { type: "prompt" }));
        lines.push(this.formatCounter("token_usage_completion_total", data.tokens.completion, { type: "completion" }));
        lines.push(this.formatCounter("token_usage_total", data.tokens.total));
        lines.push(this.formatCounter("token_calls_total", data.tokens.calls));
        // Cost metrics
        lines.push(this.formatCounter("cost_total", data.costs.total, { unit: "dollars" }));
        for (const [model, cost] of Object.entries(data.costs.byModel)) {
            lines.push(this.formatCounter("cost_by_model_total", cost, { model }));
        }
        // Latency metrics
        lines.push(this.formatGauge("latency_avg_ms", data.latency.avg));
        lines.push(this.formatGauge("latency_p50_ms", data.latency.p50));
        lines.push(this.formatGauge("latency_p95_ms", data.latency.p95));
        lines.push(this.formatGauge("latency_p99_ms", data.latency.p99));
        lines.push(this.formatGauge("latency_min_ms", data.latency.min));
        lines.push(this.formatGauge("latency_max_ms", data.latency.max));
        lines.push(this.formatCounter("latency_count_total", data.latency.count));
        // KV Cache metrics
        lines.push(this.formatGauge("kv_cache_hit_rate", data.kvCache.hitRate));
        lines.push(this.formatCounter("kv_cache_total_tokens", data.kvCache.totalTokens));
        lines.push(this.formatCounter("kv_cache_cached_tokens", data.kvCache.cacheTokens));
        // Alert metrics
        lines.push(this.formatGauge("alert_firing_count", data.alerts.firing));
        lines.push(this.formatGauge("alert_resolved_count", data.alerts.resolved));
        lines.push(this.formatCounter("alert_total_count", data.alerts.total));
        return lines.join("\n") + "\n";
    }
    getContentType() {
        return "text/plain; version=0.0.4; charset=utf-8";
    }
    // ──────────────────────────────────────────────────────────
    // Formatting Methods
    // ──────────────────────────────────────────────────────────
    formatCounter(name, value, labels) {
        const fullName = this.formatName(name);
        const helpLine = this.includeHelp
            ? `# HELP ${fullName} ${this.getHelpText(name)}\n`
            : "";
        const typeLine = `# TYPE ${fullName} counter\n`;
        const labelStr = this.formatLabels(labels);
        const valueLine = `${fullName}${labelStr} ${this.formatValue(value)}`;
        return helpLine + typeLine + valueLine;
    }
    formatGauge(name, value, labels) {
        const fullName = this.formatName(name);
        const helpLine = this.includeHelp
            ? `# HELP ${fullName} ${this.getHelpText(name)}\n`
            : "";
        const typeLine = `# TYPE ${fullName} gauge\n`;
        const labelStr = this.formatLabels(labels);
        const valueLine = `${fullName}${labelStr} ${this.formatValue(value)}`;
        return helpLine + typeLine + valueLine;
    }
    formatLabels(labels) {
        if (!labels || Object.keys(labels).length === 0)
            return "";
        const pairs = Object.entries(labels)
            .map(([k, v]) => `${k}="${this.escapeLabelValue(v)}"`)
            .join(",");
        return `{${pairs}}`;
    }
    escapeLabelValue(value) {
        return value
            .replace(/\\/g, "\\\\")
            .replace(/"/g, '\\"')
            .replace(/\n/g, "\\n");
    }
    getHelpText(name) {
        const helpMap = {
            token_usage_prompt_total: "Total prompt tokens used",
            token_usage_completion_total: "Total completion tokens generated",
            token_usage_total: "Total tokens (prompt + completion)",
            token_calls_total: "Total number of API calls",
            cost_total: "Total cost in dollars",
            cost_by_model_total: "Cost by model in dollars",
            latency_avg_ms: "Average latency in milliseconds",
            latency_p50_ms: "50th percentile latency in milliseconds",
            latency_p95_ms: "95th percentile latency in milliseconds",
            latency_p99_ms: "99th percentile latency in milliseconds",
            latency_min_ms: "Minimum latency in milliseconds",
            latency_max_ms: "Maximum latency in milliseconds",
            latency_count_total: "Total number of latency samples",
            kv_cache_hit_rate: "KV cache hit rate (0-1)",
            kv_cache_total_tokens: "Total tokens in KV cache",
            kv_cache_cached_tokens: "Cached tokens in KV cache",
            alert_firing_count: "Number of currently firing alerts",
            alert_resolved_count: "Number of resolved alerts",
            alert_total_count: "Total number of alerts",
        };
        return helpMap[name] ?? "Metric value";
    }
}
exports.PrometheusExporter = PrometheusExporter;
