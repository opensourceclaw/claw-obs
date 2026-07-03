/**
 * Base Exporter
 * v1.3.0 - Abstract exporter class
 */

import type { MetricsData } from "./types.js";

/**
 * Base Exporter
 * Defines common exporter interface
 */
export abstract class BaseExporter {
  protected prefix: string;

  constructor(config: { prefix?: string } = {}) {
    this.prefix = config.prefix ?? "claw_obs";
  }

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
  protected formatName(name: string): string {
    return `${this.prefix}_${name}`;
  }

  /**
   * Format numeric value
   */
  protected formatValue(value: number): string {
    if (value === Infinity) return "+Inf";
    if (value === -Infinity) return "-Inf";
    if (isNaN(value)) return "NaN";
    return value.toString();
  }
}