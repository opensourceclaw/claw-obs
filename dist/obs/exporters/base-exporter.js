"use strict";
/**
 * Base Exporter
 * v1.3.0 - Abstract exporter class
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseExporter = void 0;
/**
 * Base Exporter
 * Defines common exporter interface
 */
class BaseExporter {
    prefix;
    constructor(config = {}) {
        this.prefix = config.prefix ?? "claw_obs";
    }
    /**
     * Format metric name with prefix
     */
    formatName(name) {
        return `${this.prefix}_${name}`;
    }
    /**
     * Format numeric value
     */
    formatValue(value) {
        if (value === Infinity)
            return "+Inf";
        if (value === -Infinity)
            return "-Inf";
        if (isNaN(value))
            return "NaN";
        return value.toString();
    }
}
exports.BaseExporter = BaseExporter;
