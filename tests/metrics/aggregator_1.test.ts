import { describe, expect, it } from "vitest";
import { MetricsAggregator } from "../../src/metrics/aggregator";

describe("MetricsAggregator", () => {
  it("collects and aggregates metrics across components", () => {
    const agg = new MetricsAggregator();
    agg.collect("agent-a", { cpu: 10, mem: 200 });
    agg.collect("agent-b", { cpu: 30, mem: 100 });

    const result = agg.aggregate();
    expect(result.cpu).toEqual({ min: 10, max: 30, avg: 20 });
    expect(result.mem).toEqual({ min: 100, max: 200, avg: 150 });
  });

  it("returns collected data in order", () => {
    const agg = new MetricsAggregator();
    agg.collect("a", { cpu: 1 });
    agg.collect("b", { cpu: 2 });
    const data = agg.getData();
    expect(data).toHaveLength(2);
    expect(data[0].component).toBe("a");
    expect(data[1].component).toBe("b");
  });
});
