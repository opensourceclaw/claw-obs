import { describe, expect, it } from "vitest";
import { MetricsAggregator } from "../../src/metrics/aggregator";

describe("MetricsAggregator dashboard", () => {
  it("exports dashboard with version, aggregates and trends", () => {
    const agg = new MetricsAggregator();
    agg.collect("agent-a", { tokens: 10 });
    agg.collect("agent-b", { tokens: 30 });

    const dash = agg.exportDashboard();
    expect(dash.version).toBe("2.3.0");
    expect(dash.aggregates.tokens).toEqual({ min: 10, max: 30, avg: 20 });
    expect(dash.trends).toHaveLength(1);
    expect(dash.trends[0].values).toEqual([10, 30]);
  });

  it("limits history to maxHistory entries", () => {
    const agg = new MetricsAggregator();
    for (let i = 0; i < 150; i++) {
      agg.collect(`c${i}`, { cpu: i });
    }
    expect(agg.getData()).toHaveLength(100);
  });
});
