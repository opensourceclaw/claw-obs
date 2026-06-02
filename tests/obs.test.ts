import { describe, it, expect, beforeEach } from "vitest";
import { EventBus } from "../src/obs/core/event_bus";
import { AgentTracer } from "../src/obs/tracing/agent_tracer";
import { TokenCounter, CostTracker } from "../src/obs/metrics/token_counter";
import { KVCacheMonitor } from "../src/obs/metrics/kv_cache_monitor";
import { LatencyTracker, AnomalyDetector } from "../src/obs/metrics/latency_tracker";

describe("EventBus", () => {
  let bus: EventBus;
  beforeEach(() => { bus = new EventBus(); });

  it("emits events to listeners", () => {
    let received: unknown = null;
    bus.on("test", (d) => { received = d; });
    bus.emit("test", { value: 42 });
    expect(received).toEqual({ value: 42 });
  });

  it("supports multiple listeners", () => {
    let count = 0;
    bus.on("x", () => count++);
    bus.on("x", () => count++);
    bus.emit("x", null);
    expect(count).toBe(2);
  });

  it("off removes listener", () => {
    let count = 0;
    const fn = () => count++;
    bus.on("y", fn);
    bus.off("y", fn);
    bus.emit("y", null);
    expect(count).toBe(0);
  });

  it("listenerCount returns correct count", () => {
    bus.on("z", () => {});
    bus.on("z", () => {});
    expect(bus.listenerCount("z")).toBe(2);
    expect(bus.listenerCount("nonexistent")).toBe(0);
  });
});

describe("AgentTracer", () => {
  let tracer: AgentTracer;
  beforeEach(() => { tracer = new AgentTracer(); });

  it("starts and ends a trace", () => {
    const ctx = tracer.startTrace();
    expect(ctx.traceId).toContain("trace-");
    expect(ctx.sampled).toBe(true);
  });

  it("creates child spans with parent", () => {
    const parent = tracer.startTrace();
    const child = tracer.startSpan("llm-call", "llm", parent);
    expect(child.traceId).toBe(parent.traceId);
    expect(child.parentSpanId).toBe(parent.spanId);
  });

  it("sets attributes and events on spans", () => {
    const ctx = tracer.startSpan("test", "tool");
    tracer.setAttribute(ctx.spanId, "model", "gpt-4");
    tracer.addEvent(ctx.spanId, "token_used", { count: 100 });
    const span = tracer.endSpan(ctx.spanId);
    expect(span!.attributes["model"]).toBe("gpt-4");
    expect(span!.events[0].name).toBe("token_used");
  });

  it("ends span with status", () => {
    const ctx = tracer.startSpan("test", "agent");
    const span = tracer.endSpan(ctx.spanId, "error");
    expect(span!.status).toBe("error");
    expect(span!.endTime).toBeDefined();
  });

  it("collects trace spans", () => {
    const parent = tracer.startTrace();
    const child1 = tracer.startSpan("step1", "tool", parent);
    const child2 = tracer.startSpan("step2", "llm", parent);
    tracer.endSpan(child1.spanId);
    tracer.endSpan(child2.spanId);
    const trace = tracer.collectTrace(parent.traceId);
    expect(trace.spans.length).toBe(2);
  });

  it("activeCount reflects current spans", () => {
    expect(tracer.activeCount).toBe(0);
    const ctx = tracer.startSpan("a", "agent");
    expect(tracer.activeCount).toBe(1);
    tracer.endSpan(ctx.spanId);
    expect(tracer.activeCount).toBe(0);
  });
});

describe("TokenCounter", () => {
  it("records tokens and returns totals", () => {
    const tc = new TokenCounter();
    tc.record(100, 50);
    tc.record(200, 100);
    expect(tc.totals.prompt).toBe(300);
    expect(tc.totals.completion).toBe(150);
    expect(tc.totals.total).toBe(450);
    expect(tc.totals.calls).toBe(2);
  });

  it("calculates average per call", () => {
    const tc = new TokenCounter();
    tc.record(100, 50);
    expect(tc.averagePerCall).toBe(150);
  });

  it("handles zero calls", () => {
    const tc = new TokenCounter();
    expect(tc.averagePerCall).toBe(0);
  });
});

describe("CostTracker", () => {
  it("tracks costs by model", () => {
    const ct = new CostTracker();
    ct.record("gpt-4", 1000, 500); // 1000*0.03 + 500*0.06 = 30+30 = 60 per 1K
    const t = ct.totals;
    expect(t.total).toBeGreaterThan(0);
  });

  it("uses default pricing for unknown models", () => {
    const ct = new CostTracker();
    ct.record("unknown-model", 1000, 500);
    expect(ct.totals.total).toBeGreaterThan(0);
  });
});

describe("KVCacheMonitor", () => {
  let monitor: KVCacheMonitor;
  beforeEach(() => { monitor = new KVCacheMonitor(); });

  it("records snapshots", () => {
    const snap = monitor.snapshot({ totalTokens: 1000, cacheTokens: 800, layerUtilization: [0.9, 0.8, 0.7] });
    expect(snap.hitRate).toBe(0.8);
    expect(snap.missTokens).toBe(200);
  });

  it("calculates average hit rate", () => {
    monitor.snapshot({ totalTokens: 1000, cacheTokens: 900, layerUtilization: [0.9] });
    monitor.snapshot({ totalTokens: 1000, cacheTokens: 700, layerUtilization: [0.7] });
    expect(monitor.averageHitRate(60000)).toBe(0.8);
  });

  it("detects degradation", () => {
    // Old: high hit rate
    for (let i = 0; i < 5; i++) monitor.snapshot({ totalTokens: 1000, cacheTokens: 900, layerUtilization: [0.9] });
    // Recent: low hit rate
    for (let i = 0; i < 5; i++) monitor.snapshot({ totalTokens: 1000, cacheTokens: 500, layerUtilization: [0.5] });
    expect(monitor.detectDegradation(0.2)).toBe(true);
  });

  it("no degradation when stable", () => {
    for (let i = 0; i < 10; i++) monitor.snapshot({ totalTokens: 1000, cacheTokens: 800, layerUtilization: [0.8] });
    expect(monitor.detectDegradation()).toBe(false);
  });

  it("layer summary returns stats", () => {
    monitor.snapshot({ totalTokens: 1000, cacheTokens: 800, layerUtilization: [0.5, 0.8, 1.0] });
    const summary = monitor.layerSummary();
    expect(summary!.maxLayer).toBe(1.0);
    expect(summary!.minLayer).toBe(0.5);
  });

  it("length tracks snapshots", () => {
    monitor.snapshot({ totalTokens: 100, cacheTokens: 50, layerUtilization: [0.5] });
    monitor.snapshot({ totalTokens: 200, cacheTokens: 100, layerUtilization: [0.5] });
    expect(monitor.length).toBe(2);
  });
});

describe("LatencyTracker", () => {
  it("tracks latency samples", () => {
    const lt = new LatencyTracker();
    lt.record(100);
    lt.record(200);
    lt.record(300);
    const stats = lt.stats();
    expect(stats.count).toBe(3);
    expect(stats.avg).toBe(200);
    expect(stats.p50).toBe(200);
    expect(stats.min).toBe(100);
    expect(stats.max).toBe(300);
  });

  it("handles empty stats", () => {
    const lt = new LatencyTracker();
    expect(lt.stats().count).toBe(0);
  });
});

describe("AnomalyDetector", () => {
  let detector: AnomalyDetector;
  beforeEach(() => { detector = new AnomalyDetector(); });

  it("detects token spike", () => {
    const event = detector.checkTokenSpike(1000, 100);
    expect(event).not.toBeNull();
    expect(event!.type).toBe("token_spike");
    expect(event!.severity).toBe("critical");
  });

  it("no spike when normal", () => {
    const event = detector.checkTokenSpike(150, 100);
    expect(event).toBeNull();
  });

  it("detects latency anomaly", () => {
    const event = detector.checkLatencyAnomaly(5000, 100);
    expect(event).not.toBeNull();
    expect(event!.type).toBe("latency_spike");
    expect(event!.severity).toBe("critical");
  });

  it("records events with timestamps", () => {
    const event = detector.checkTokenSpike(500, 100);
    expect(event!.timestamp).toBeGreaterThan(0);
  });

  it("counts critical events", () => {
    detector.checkTokenSpike(1000, 100);
    detector.checkLatencyAnomaly(5000, 100);
    expect(detector.criticalCount).toBe(2);
  });
});
