/** claw-obs v1.0.0 — Agent Tracer */
import type { Span, SpanKind, SpanStatus, TimedEvent, TraceContext } from "../models";

let idCounter = 0;
function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${++idCounter}-${Math.random().toString(36).slice(2, 9)}`;
}

export class AgentTracer {
  private activeSpans = new Map<string, Span>();
  private finishedSpans: Span[] = [];

  /** Start a new trace */
  startTrace(): TraceContext {
    const traceId = nextId("trace");
    return { traceId, spanId: traceId, sampled: true };
  }

  /** Start a child span */
  startSpan(
    name: string,
    kind: SpanKind,
    parent?: TraceContext
  ): TraceContext {
    const traceId = parent?.traceId ?? nextId("trace");
    const spanId = nextId("span");
    const span: Span = {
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
  setAttribute(spanId: string, key: string, value: string | number | boolean): void {
    const span = this.activeSpans.get(spanId);
    if (span) span.attributes[key] = value;
  }

  /** Add event to active span */
  addEvent(spanId: string, name: string, attrs: Record<string, string | number | boolean> = {}): void {
    const span = this.activeSpans.get(spanId);
    if (span) span.events.push({ name, timestamp: Date.now(), attributes: attrs });
  }

  /** End a span */
  endSpan(spanId: string, status: SpanStatus = "ok"): Span | null {
    const span = this.activeSpans.get(spanId);
    if (!span) return null;
    span.endTime = Date.now();
    span.status = status;
    this.activeSpans.delete(spanId);
    this.finishedSpans.push(span);
    return span;
  }

  /** Collect all spans for a trace */
  collectTrace(traceId: string): { traceId: string; spans: Span[] } {
    const spans = this.finishedSpans.filter((s) => s.traceId === traceId);
    for (const span of this.activeSpans.values()) {
      if (span.traceId === traceId) spans.push(span);
    }
    return { traceId, spans };
  }

  /** Get active span count */
  get activeCount(): number {
    return this.activeSpans.size;
  }
}
