"use strict";
/**
 * Exporters Module
 * v1.3.0
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsExporter = exports.JsonExporter = exports.PrometheusExporter = exports.BaseExporter = void 0;
const prometheus_exporter_js_1 = require("./prometheus-exporter.js");
const json_exporter_js_1 = require("./json-exporter.js");
var base_exporter_js_1 = require("./base-exporter.js");
Object.defineProperty(exports, "BaseExporter", { enumerable: true, get: function () { return base_exporter_js_1.BaseExporter; } });
var prometheus_exporter_js_2 = require("./prometheus-exporter.js");
Object.defineProperty(exports, "PrometheusExporter", { enumerable: true, get: function () { return prometheus_exporter_js_2.PrometheusExporter; } });
var json_exporter_js_2 = require("./json-exporter.js");
Object.defineProperty(exports, "JsonExporter", { enumerable: true, get: function () { return json_exporter_js_2.JsonExporter; } });
__exportStar(require("./types.js"), exports);
/**
 * Metrics Exporter Manager
 * Manages multiple exporters
 */
class MetricsExporter {
    exporters = new Map();
    constructor() {
        this.registerExporter("prometheus", new prometheus_exporter_js_1.PrometheusExporter());
        this.registerExporter("json", new json_exporter_js_1.JsonExporter());
    }
    /**
     * Register exporter
     */
    registerExporter(name, exporter) {
        this.exporters.set(name, exporter);
    }
    /**
     * Get exporter
     */
    getExporter(name) {
        return this.exporters.get(name);
    }
    /**
     * Export metrics
     */
    export(name, data) {
        const exporter = this.exporters.get(name);
        if (!exporter)
            return null;
        return exporter.export(data).toString();
    }
    /**
     * Get content type
     */
    getContentType(name) {
        const exporter = this.exporters.get(name);
        if (!exporter)
            return null;
        return exporter.getContentType();
    }
    /**
     * Get exporter names
     */
    getExporterNames() {
        return Array.from(this.exporters.keys());
    }
    /**
     * Remove exporter
     */
    removeExporter(name) {
        return this.exporters.delete(name);
    }
}
exports.MetricsExporter = MetricsExporter;
