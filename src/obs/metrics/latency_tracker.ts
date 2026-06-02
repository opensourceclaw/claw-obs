/** claw-obs v1.0.0 — Latency Tracker */
export class LatencyTracker {
  private samples: number[] = [];
  private maxSamples = 1000;

  record(ms: number): void {
    this.samples.push(ms);
    if (this.samples.length > this.maxSamples) {
      this.samples = this.samples.slice(-this.maxSamples);
    }
  }

  stats(): { count: number; avg: number; p50: number; p95: number; p99: number; min: number; max: number } {
    if (this.samples.length === 0) {
      return { count: 0, avg: 0, p50: 0, p95: 0, p99: 0, min: 0, max: 0 };
    }
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p = (pct: number) => sorted[Math.floor(sorted.length * pct)] ?? sorted[sorted.length - 1];
    return {
      count: sorted.length,
      avg: Math.round(sorted.reduce((s, v) => s + v, 0) / sorted.length * 100) / 100,
      p50: p(0.5),
      p95: p(0.95),
      p99: p(0.99),
      min: sorted[0],
      max: sorted[sorted.length - 1],
    };
  }

  reset(): void { this.samples = []; }
}

/** claw-obs v1.0.0 — Anomaly Detector */
import type { AnomalyEvent } from "../models";

export class AnomalyDetector {
  private events: AnomalyEvent[] = [];
  private maxEvents = 500;

  /** Detect token usage spike */
  checkTokenSpike(currentTokens: number, avgTokens: number, threshold = 2.0): AnomalyEvent | null {
    if (avgTokens <= 0) return null;
    const ratio = currentTokens / avgTokens;
    if (ratio > threshold) {
      return this.record({
        type: "token_spike",
        severity: ratio > 5 ? "critical" : ratio > 3 ? "high" : "medium",
        description: `Token usage ${ratio.toFixed(1)}x above average`,
        metrics: { currentTokens, avgTokens, ratio },
      });
    }
    return null;
  }

  /** Detect latency anomaly */
  checkLatencyAnomaly(currentMs: number, avgMs: number, threshold = 3.0): AnomalyEvent | null {
    if (avgMs <= 0) return null;
    const ratio = currentMs / avgMs;
    if (ratio > threshold) {
      return this.record({
        type: "latency_spike",
        severity: ratio > 10 ? "critical" : "high",
        description: `Latency ${ratio.toFixed(1)}x above average (${currentMs}ms vs ${avgMs.toFixed(0)}ms)`,
        metrics: { currentMs, avgMs, ratio },
      });
    }
    return null;
  }

  private record(event: Omit<AnomalyEvent, "timestamp">): AnomalyEvent {
    const full: AnomalyEvent = { ...event, timestamp: Date.now() };
    this.events.push(full);
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }
    return full;
  }

  recent(count = 10): AnomalyEvent[] {
    return this.events.slice(-count);
  }

  get criticalCount(): number {
    return this.events.filter((e) => e.severity === "critical").length;
  }

  reset(): void { this.events = []; }
}
