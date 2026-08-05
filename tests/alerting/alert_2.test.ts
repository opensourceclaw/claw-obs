import { describe, it, expect } from "vitest";
import { AlertEngine } from "../../src/alerting/engine";
describe("Alert 2", () => {
  it("breach triggers", () => { const e = new AlertEngine(); e.addRule({id:"r1",metric:"latency",threshold:100,comparison:"gt",severity:"warning",cooldownMs:0}); expect(e.evaluate("latency",150).length).toBe(1); });
  it("below threshold silent", () => { const e = new AlertEngine(); e.addRule({id:"r1",metric:"cpu",threshold:90,comparison:"gt",severity:"critical",cooldownMs:0}); expect(e.evaluate("cpu",50)).toEqual([]); });
  it("dedup during cooldown", () => { const e = new AlertEngine(); e.addRule({id:"r1",metric:"cpu",threshold:80,comparison:"gt",severity:"critical",cooldownMs:60000}); e.evaluate("cpu",90); expect(e.evaluate("cpu",99)).toEqual([]); });
  it("stats track severity", () => { const e = new AlertEngine(); e.addRule({id:"r1",metric:"mem",threshold:90,comparison:"gt",severity:"critical",cooldownMs:0}); e.evaluate("mem",95); expect(e.getStats().total).toBe(1); });
});
