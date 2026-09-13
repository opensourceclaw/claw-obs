/** claw-obs v2.5.0 — constants hub export lock (design §7). */
import { describe, it, expect } from "vitest";
import { DEFAULT_TOOL_CLASSIFICATION } from "../../src/metrics/constants";

describe("constants hub", () => {
  it("classification table exported with expected categories", () => {
    expect(DEFAULT_TOOL_CLASSIFICATION["read"]).toBe("read");
    expect(DEFAULT_TOOL_CLASSIFICATION["grep"]).toBe("read");
    expect(DEFAULT_TOOL_CLASSIFICATION["edit"]).toBe("write");
    expect(DEFAULT_TOOL_CLASSIFICATION["bash"]).toBe("write");
    expect(DEFAULT_TOOL_CLASSIFICATION["vitest"]).toBe("verify");
    expect(DEFAULT_TOOL_CLASSIFICATION["tsc"]).toBe("verify");
  });

  it("table is exact-name (close relatives NOT present — misclassification guard)", () => {
    expect(DEFAULT_TOOL_CLASSIFICATION["Read"]).toBeUndefined();
    expect(DEFAULT_TOOL_CLASSIFICATION["testing"]).toBeUndefined();
    expect(DEFAULT_TOOL_CLASSIFICATION["reader"]).toBeUndefined();
  });
});
