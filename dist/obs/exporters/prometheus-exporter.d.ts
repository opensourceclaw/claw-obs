/**
 * Prometheus Exporter
 * v1.3.0 - Prometheus text-based exposition format
 */
import { BaseExporter } from "./base-exporter.js";
import type { MetricsData, PrometheusExporterConfig } from "./types.js";
/**
 * Prometheus Exporter
 * Implements Prometheus text-based exposition format
 */
export declare class PrometheusExporter extends BaseExporter {
    private includeHelp;
    constructor(config?: Partial<PrometheusExporterConfig>);
    /**
     * Export Prometheus format metrics
     */
    export(data: MetricsData): string;
    getContentType(): string;
    private formatCounter;
    private formatGauge;
    private formatLabels;
    private escapeLabelValue;
    private getHelpText;
}
