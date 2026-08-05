/**
 * Exporters Module
 * v1.3.0
 */
import { BaseExporter } from "./base-exporter.js";
import type { MetricsData } from "./types.js";
export { BaseExporter } from "./base-exporter.js";
export { PrometheusExporter } from "./prometheus-exporter.js";
export { JsonExporter } from "./json-exporter.js";
export * from "./types.js";
/**
 * Metrics Exporter Manager
 * Manages multiple exporters
 */
export declare class MetricsExporter {
    private exporters;
    constructor();
    /**
     * Register exporter
     */
    registerExporter(name: string, exporter: BaseExporter): void;
    /**
     * Get exporter
     */
    getExporter(name: string): BaseExporter | undefined;
    /**
     * Export metrics
     */
    export(name: string, data: MetricsData): string | null;
    /**
     * Get content type
     */
    getContentType(name: string): string | null;
    /**
     * Get exporter names
     */
    getExporterNames(): string[];
    /**
     * Remove exporter
     */
    removeExporter(name: string): boolean;
}
