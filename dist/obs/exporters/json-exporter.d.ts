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
export declare class JsonExporter extends BaseExporter {
    private prettyPrint;
    private includeMetadata;
    constructor(config?: Partial<JsonExporterConfig>);
    /**
     * Export JSON format metrics
     */
    export(data: MetricsData): string;
    getContentType(): string;
}
