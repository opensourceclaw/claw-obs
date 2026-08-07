/** claw-obs v2.3.0 — Multi-Metrics Aggregation & Dashboard */

export interface ComponentMetrics {
  component: string;
  metrics: Record<string, number>;
  timestamp: string;
}

export interface DashboardData {
  version: string;
  generatedAt: string;
  components: ComponentMetrics[];
  aggregates: Record<string, { min: number; max: number; avg: number }>;
  trends: Array<{ metric: string; values: number[] }>;
}

export class MetricsAggregator {
  private data: ComponentMetrics[] = [];
  private maxHistory = 100;

  collect(component: string, metrics: Record<string, number>): void {
    this.data.push({ component, metrics, timestamp: new Date().toISOString() });
    if (this.data.length > this.maxHistory) this.data.shift();
  }

  aggregate(): Record<string, { min: number; max: number; avg: number }> {
    const all: Record<string, number[]> = {};
    for (const entry of this.data) {
      for (const [k, v] of Object.entries(entry.metrics)) {
        if (!all[k]) all[k] = [];
        all[k].push(v);
      }
    }
    const result: Record<string, { min: number; max: number; avg: number }> = {};
    for (const [k, vals] of Object.entries(all)) {
      result[k] = { min: Math.min(...vals), max: Math.max(...vals), avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) / 100 };
    }
    return result;
  }

  exportDashboard(): DashboardData {
    const trends: Array<{ metric: string; values: number[] }> = [];
    const metricNames = new Set<string>();
    for (const e of this.data) for (const k of Object.keys(e.metrics)) metricNames.add(k);
    for (const m of metricNames) {
      trends.push({ metric: m, values: this.data.map(e => e.metrics[m] ?? 0) });
    }
    return { version: "2.3.0", generatedAt: new Date().toISOString(), components: [...this.data], aggregates: this.aggregate(), trends };
  }

  getData(): ComponentMetrics[] { return [...this.data]; }
}
