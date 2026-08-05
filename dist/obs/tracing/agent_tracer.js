"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentTracer = void 0;
let idCounter = 0;
function nextId(prefix) {
    return `${prefix}-${Date.now()}-${++idCounter}-${Math.random().toString(36).slice(2, 9)}`;
}
class AgentTracer {
    activeSpans = new Map();
    finishedSpans = [];
    /** Start a new trace */
    startTrace() {
        const traceId = nextId("trace");
        return { traceId, spanId: traceId, sampled: true };
    }
    /** Start a child span */
    startSpan(name, kind, parent) {
        const traceId = parent?.traceId ?? nextId("trace");
        const spanId = nextId("span");
        const span = {
            name,
            kind,
            traceId,
            spanId,
            parentSpanId: parent?.spanId,
            startTime: Date.now(),
            status: "unset",
            attributes: {},
            events: [],
        };
        this.activeSpans.set(spanId, span);
        return { traceId, spanId, parentSpanId: parent?.spanId, sampled: true };
    }
    /** Add attribute to active span */
    setAttribute(spanId, key, value) {
        const span = this.activeSpans.get(spanId);
        if (span)
            span.attributes[key] = value;
    }
    /** Add event to active span */
    addEvent(spanId, name, attrs = {}) {
        const span = this.activeSpans.get(spanId);
        if (span)
            span.events.push({ name, timestamp: Date.now(), attributes: attrs });
    }
    /** End a span */
    endSpan(spanId, status = "ok") {
        const span = this.activeSpans.get(spanId);
        if (!span)
            return null;
        span.endTime = Date.now();
        span.status = status;
        this.activeSpans.delete(spanId);
        this.finishedSpans.push(span);
        return span;
    }
    /** Collect all spans for a trace */
    collectTrace(traceId) {
        const spans = this.finishedSpans.filter((s) => s.traceId === traceId);
        for (const span of this.activeSpans.values()) {
            if (span.traceId === traceId)
                spans.push(span);
        }
        return { traceId, spans };
    }
    /** Get active span count */
    get activeCount() {
        return this.activeSpans.size;
    }
}
exports.AgentTracer = AgentTracer;
