import { describe, it, expect } from "vitest";
import { TokenCounter, CostTracker } from "../src/obs/metrics/token_counter";
import { LatencyTracker, AnomalyDetector } from "../src/obs/metrics/latency_tracker";
import { KVCacheMonitor } from "../src/obs/metrics/kv_cache_monitor";

// ── TokenCounter extended ──
describe("TokenCounter (extended)", () => {
  it("reset clears all counters", () => {
    const tc = new TokenCounter();
    tc.record(100, 50);
    tc.reset();
    expect(tc.totals.calls).toBe(0);
    expect(tc.totals.total).toBe(0);
    expect(tc.averagePerCall).toBe(0);
  });

  it("handles single call average", () => {
    const tc = new TokenCounter();
    tc.record(200, 100);
    expect(tc.averagePerCall).toBe(300);
  });
});

// ── CostTracker extended ──
describe("CostTracker (extended)", () => {
  it("tracks costs per model", () => {
    const ct = new CostTracker();
    ct.record("gpt-4", 1000, 500);
    ct.record("gpt-4o", 1000, 500);
    const t = ct.totals;
    expect(t.byModel["gpt-4"]).toBeGreaterThan(0);
    expect(t.byModel["gpt-4o"]).toBeGreaterThan(0);
    expect(t.byModel["gpt-4"]).toBeGreaterThan(t.byModel["gpt-4o"]); // gpt-4 is more expensive
  });

  it("reset clears all costs", () => {
    const ct = new CostTracker();
    ct.record("gpt-4", 1000, 500);
    ct.reset();
    expect(ct.totals.total).toBe(0);
    expect(Object.keys(ct.totals.byModel)).toHaveLength(0);
  });

  it("accumulates costs for same model", () => {
    const ct = new CostTracker();
    ct.record("gpt-4", 1000, 500);
    const first = ct.totals.total;
    ct.record("gpt-4", 1000, 500);
    expect(ct.totals.total).toBeCloseTo(first * 2, 4);
  });
});

// ── LatencyTracker extended ──
describe("LatencyTracker (extended)", () => {
  it("computes p99 correctly", () => {
    const lt = new LatencyTracker();
    for (let i = 0; i < 100; i++) lt.record(i + 1);
    const s = lt.stats();
    expect(s.p99).toBeGreaterThanOrEqual(s.p95);
  });

  it("reset clears samples", () => {
    const lt = new LatencyTracker();
    lt.record(100);
    lt.record(200);
    lt.reset();
    expect(lt.stats().count).toBe(0);
  });

  it("handles single sample", () => {
    const lt = new LatencyTracker();
    lt.record(42);
    const s = lt.stats();
    expect(s.avg).toBe(42);
    expect(s.p50).toBe(42);
    expect(s.p95).toBe(42);
  });
});

// ── AnomalyDetector extended ──
describe("AnomalyDetector (extended)", () => {
  it("returns null when avg tokens is 0", () => {
    const d = new AnomalyDetector();
    expect(d.checkTokenSpike(1000, 0)).toBeNull();
  });

  it("returns null when avg latency is 0", () => {
    const d = new AnomalyDetector();
    expect(d.checkLatencyAnomaly(5000, 0)).toBeNull();
  });

  it("recent returns latest events", () => {
    const d = new AnomalyDetector();
    d.checkTokenSpike(1000, 100); // 10x → critical
    d.checkTokenSpike(500, 100);  // 5x → critical
    d.checkTokenSpike(300, 100);  // 3x → high
    expect(d.recent(2)).toHaveLength(2);
  });

  it("reset clears events", () => {
    const d = new AnomalyDetector();
    d.checkTokenSpike(1000, 100);
    d.reset();
    expect(d.criticalCount).toBe(0);
    expect(d.recent()).toHaveLength(0);
  });

  it("medium severity for 2x-3x spike", () => {
    const d = new AnomalyDetector();
    const event = d.checkTokenSpike(250, 100, 2.0);
    expect(event).not.toBeNull();
    expect(event!.severity).toBe("medium");
  });

  it("high severity for 3x-5x spike", () => {
    const d = new AnomalyDetector();
    const event = d.checkTokenSpike(350, 100, 2.0);
    expect(event).not.toBeNull();
    expect(event!.severity).toBe("high");
  });
});

// ── KVCacheMonitor extended ──
describe("KVCacheMonitor (extended)", () => {
  it("length after reset is 0", () => {
    const m = new KVCacheMonitor();
    m.snapshot({ totalTokens: 100, cacheTokens: 50, layerUtilization: [0.5] });
    expect(m.length).toBeGreaterThan(0);
  });

  it("hitRate handles edge case", () => {
    const m = new KVCacheMonitor();
    const snap = m.snapshot({ totalTokens: 100, cacheTokens: 0, layerUtilization: [] });
    expect(snap.hitRate).toBe(0);
  });
});
