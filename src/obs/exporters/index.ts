/**
 * Exporters Module
 * v1.3.0
 */

import { BaseExporter } from "./base-exporter.js";
import { PrometheusExporter } from "./prometheus-exporter.js";
import { JsonExporter } from "./json-exporter.js";
import type { MetricsData } from "./types.js";

export { BaseExporter } from "./base-exporter.js";
export { PrometheusExporter } from "./prometheus-exporter.js";
export { JsonExporter } from "./json-exporter.js";
export * from "./types.js";

/**
 * Metrics Exporter Manager
 * Manages multiple exporters
 */
export class MetricsExporter {
  private exporters: Map<string, BaseExporter> = new Map();

  constructor() {
    this.registerExporter("prometheus", new PrometheusExporter());
    this.registerExporter("json", new JsonExporter());
  }

  /**
   * Register exporter
   */
  registerExporter(name: string, exporter: BaseExporter): void {
    this.exporters.set(name, exporter);
  }

  /**
   * Get exporter
   */
  getExporter(name: string): BaseExporter | undefined {
    return this.exporters.get(name);
  }

  /**
   * Export metrics
   */
  export(name: string, data: MetricsData): string | null {
    const exporter = this.exporters.get(name);
    if (!exporter) return null;
    return exporter.export(data).toString();
  }

  /**
   * Get content type
   */
  getContentType(name: string): string | null {
    const exporter = this.exporters.get(name);
    if (!exporter) return null;
    return exporter.getContentType();
  }

  /**
   * Get exporter names
   */
  getExporterNames(): string[] {
    return Array.from(this.exporters.keys());
  }

  /**
   * Remove exporter
   */
  removeExporter(name: string): boolean {
    return this.exporters.delete(name);
  }
}