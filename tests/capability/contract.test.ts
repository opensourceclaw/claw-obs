/** claw-obs v2.0.0 — IObservationCapability Contract Tests */
import { describe, it, expect } from "vitest";
import { ObservationCapability } from "../../src/capability/observation-capability";
import type { IObservationCapability } from "../../src/capability/types";

describe("IObservationCapability Contract", () => {
  it("ObservationCapability satisfies IObservationCapability interface", () => {
    const cap: IObservationCapability = new ObservationCapability();
    expect(cap.name).toBe("observation");
    expect(cap.version).toBe("2.0.0");
    expect(typeof cap.observe).toBe("function");
    expect(typeof cap.collectMetrics).toBe("function");
    expect(typeof cap.detectAnomalies).toBe("function");
    expect(typeof cap.dispose).toBe("function");
  });

  it("all methods return Promises", async () => {
    const cap = new ObservationCapability();
    expect(cap.observe()).toBeInstanceOf(Promise);
    expect(cap.collectMetrics()).toBeInstanceOf(Promise);
    expect(cap.detectAnomalies()).toBeInstanceOf(Promise);
    expect(cap.dispose()).toBeInstanceOf(Promise);
    await cap.dispose();
  });

  it("observe result has required fields", async () => {
    const cap = new ObservationCapability();
    const result = await cap.observe();
    expect(result).toHaveProperty("traceCtx");
    expect(result).toHaveProperty("status");
    expect(result.traceCtx).toHaveProperty("traceId");
    expect(result.traceCtx).toHaveProperty("sampled");
    await cap.dispose();
  });

  it("collectMetrics result has required fields", async () => {
    const cap = new ObservationCapability();
    const result = await cap.collectMetrics();
    expect(result).toHaveProperty("timestamp");
    expect(result).toHaveProperty("tokens");
    expect(result).toHaveProperty("cost");
    expect(result).toHaveProperty("kvCache");
    expect(result).toHaveProperty("latency");
    expect(result.tokens).toHaveProperty("prompt");
    expect(result.tokens).toHaveProperty("completion");
    expect(result.tokens).toHaveProperty("total");
    expect(result.cost).toHaveProperty("total");
    expect(result.cost).toHaveProperty("byModel");
    await cap.dispose();
  });

  it("detectAnomalies result has required fields", async () => {
    const cap = new ObservationCapability();
    const result = await cap.detectAnomalies();
    expect(result).toHaveProperty("timestamp");
    expect(result).toHaveProperty("events");
    expect(result).toHaveProperty("pendingCount");
    expect(Array.isArray(result.events)).toBe(true);
    await cap.dispose();
  });
});
