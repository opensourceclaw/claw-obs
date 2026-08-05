/**
 * Base Exporter
 * v1.3.0 - Abstract exporter class
 */
import type { MetricsData } from "./types.js";
/**
 * Base Exporter
 * Defines common exporter interface
 */
export declare abstract class BaseExporter {
    protected prefix: string;
    constructor(config?: {
        prefix?: string;
    });
    /**
     * Export metrics data
     */
    abstract export(data: MetricsData): string | Buffer;
    /**
     * Get content type
     */
    abstract getContentType(): string;
    /**
     * Format metric name with prefix
     */
    protected formatName(name: string): string;
    /**
     * Format numeric value
     */
    protected formatValue(value: number): string;
}
