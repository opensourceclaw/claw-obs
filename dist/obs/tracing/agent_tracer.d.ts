/** claw-obs v1.0.0 — Agent Tracer */
import type { Span, SpanKind, SpanStatus, TraceContext } from "../models";
export declare class AgentTracer {
    private activeSpans;
    private finishedSpans;
    /** Start a new trace */
    startTrace(): TraceContext;
    /** Start a child span */
    startSpan(name: string, kind: SpanKind, parent?: TraceContext): TraceContext;
    /** Add attribute to active span */
    setAttribute(spanId: string, key: string, value: string | number | boolean): void;
    /** Add event to active span */
    addEvent(spanId: string, name: string, attrs?: Record<string, string | number | boolean>): void;
    /** End a span */
    endSpan(spanId: string, status?: SpanStatus): Span | null;
    /** Collect all spans for a trace */
    collectTrace(traceId: string): {
        traceId: string;
        spans: Span[];
    };
    /** Get active span count */
    get activeCount(): number;
}
