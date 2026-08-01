/** claw-obs v2.0.0 — ObservationCapability Tests */
import { describe, it, expect, beforeEach } from "vitest";
import { ObservationCapability } from "../../src/capability/observation-capability";

describe("ObservationCapability", () => {
  let cap: ObservationCapability;

  beforeEach(() => {
    cap = new ObservationCapability();
  });

  it("should have name 'observation'", () => {
    expect(cap.name).toBe("observation");
  });

  it("should have version '2.0.0'", () => {
    expect(cap.version).toBe("2.0.0");
  });

  it("should start observation session", async () => {
    const result = await cap.observe();
    expect(result.status).toBe("started");
    expect(result.traceCtx.traceId).toBeDefined();
    expect(result.traceCtx.sampled).toBe(true);
  });

  it("should observe with context", async () => {
    const result = await cap.observe({ name: "test-span", kind: "agent" });
    expect(result.status).toBe("started");
  });

  it("should collect metrics", async () => {
    const metrics = await cap.collectMetrics();
    expect(metrics.timestamp).toBeGreaterThan(0);
    expect(metrics.tokens).toBeDefined();
    expect(metrics.cost).toBeDefined();
    expect(metrics.latency).toBeDefined();
  });

  it("should collect metrics with filter", async () => {
    const metrics = await cap.collectMetrics({ names: ["tokens.prompt"] });
    expect(metrics).toBeDefined();
  });

  it("should detect anomalies (empty state)", async () => {
    const result = await cap.detectAnomalies();
    expect(result.events).toEqual([]);
    expect(result.pendingCount).toBe(0);
  });

  it("should detect anomalies with custom threshold", async () => {
    const result = await cap.detectAnomalies(1.5);
    expect(result.events).toEqual([]);
  });

  it("should dispose cleanly", async () => {
    await cap.dispose();
    await expect(cap.observe()).rejects.toThrow("disposed");
  });

  it("should throw on double dispose (idempotent)", async () => {
    await cap.dispose();
    await cap.dispose(); // should not throw
  });
});
