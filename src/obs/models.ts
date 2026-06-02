/** claw-obs v1.0.0 — Core Models */
import { z } from "zod";

export const SpanKind = z.enum(["agent", "tool", "llm", "internal"]);
export type SpanKind = z.infer<typeof SpanKind>;

export const SpanStatus = z.enum(["ok", "error", "unset"]);
export type SpanStatus = z.infer<typeof SpanStatus>;

export const MetricType = z.enum(["counter", "gauge", "histogram"]);
export type MetricType = z.infer<typeof MetricType>;

export interface TraceContext {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  sampled: boolean;
}

export interface Span {
  name: string;
  kind: SpanKind;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  startTime: number;
  endTime?: number;
  status: SpanStatus;
  attributes: Record<string, string | number | boolean>;
  events: TimedEvent[];
}

export interface TimedEvent {
  name: string;
  timestamp: number;
  attributes: Record<string, string | number | boolean>;
}

export interface Trace {
  traceId: string;
  spans: Span[];
  startTime: number;
  endTime?: number;
}

export interface MetricPoint {
  name: string;
  type: MetricType;
  value: number;
  timestamp: number;
  labels: Record<string, string>;
}

export interface KVSnapshot {
  timestamp: number;
  totalTokens: number;
  cacheTokens: number;
  missTokens: number;
  hitRate: number;
  layerUtilization: number[];
}

export interface AnomalyEvent {
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  timestamp: number;
  metrics: Record<string, number>;
}
