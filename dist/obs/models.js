"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricType = exports.SpanStatus = exports.SpanKind = void 0;
/** claw-obs v1.0.0 — Core Models */
const zod_1 = require("zod");
exports.SpanKind = zod_1.z.enum(["agent", "tool", "llm", "internal"]);
exports.SpanStatus = zod_1.z.enum(["ok", "error", "unset"]);
exports.MetricType = zod_1.z.enum(["counter", "gauge", "histogram"]);
