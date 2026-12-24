/**
 * claw-obs v11.8.0 WI-10 — openclaw tool surface for the 5 previously
 * unreachable capabilities: obs_detect_stall, obs_evaluate_budget,
 * obs_process_events (read), obs_behavior_metrics, obs_detect_snowball.
 *
 * Tool shells + parameter mapping only — the upstream modules stay untouched
 * except the additive readProcessEvents() reader in src/process/event_stream.ts.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { registerTools, __resetForTests } from "../../openclaw_plugin/index";
import {
  appendProcessEvents,
  defaultProcessEventStreamPath,
} from "../../src/process/event_stream";
import type { ProcessEvent } from "../../src/process/event_stream";

type ToolLike = {
  name: string;
  execute: (id: string, params: Record<string, unknown>) => Promise<unknown>;
};

const tempDirs: string[] = [];

function makeTools(): Map<string, ToolLike> {
  const raw = new Map<string, ToolLike>();
  registerTools({
    registerTool(tool: ToolLike) {
      raw.set(tool.name, tool);
    },
  } as never);
  const unwrapped = new Map<string, ToolLike>();
  for (const [name, tool] of raw) {
    unwrapped.set(name, {
      ...tool,
      execute: async (id, params) => {
        const envelope = (await tool.execute(id, params)) as {
          content?: Array<{ type?: string; text?: string }>;
        };
        expect(Array.isArray(envelope.content), `${name}.content must be an array`).toBe(true);
        expect(envelope.content![0]?.type).toBe("text");
        return JSON.parse(envelope.content![0]!.text!) as unknown;
      },
    });
  }
  return unwrapped;
}

beforeEach(() => {
  __resetForTests();
});

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe("WI-10 openclaw tool surface", () => {
  it("manifest contracts.tools matches the 11 registered tool names", () => {
    const tools = makeTools();
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, "../../openclaw.plugin.json"), "utf8")
    ) as { contracts?: { tools?: string[] } };
    expect([...tools.keys()].sort()).toEqual([...(manifest.contracts?.tools ?? [])].sort());
    expect(tools.size).toBe(11);
  });

  it("obs_detect_stall maps StallInput/StallOptions and returns stall-suspected events", async () => {
    const tools = makeTools();
    const detect = tools.get("obs_detect_stall")!;
    const events = (await detect.execute("id-1", {
      input: {
        runId: "run-stall",
        windows: [
          { id: "w1", substage: "impl", start: 0, end: 1000, errorSignatures: ["E"] },
          { id: "w2", substage: "impl", start: 1000, end: 2000, errorSignatures: ["E"] },
          { id: "w3", substage: "impl", start: 2000, end: 3000, errorSignatures: ["E"] },
        ],
        stageDurationBaselineMs: {},
      },
      options: { thresholds: { repeatErrorCount: 3 } },
    })) as Array<{ kind: string; eventId: string; runId: string; evidence: Array<{ criterion: string }> }>;

    expect(Array.isArray(events)).toBe(true);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      schemaVersion: 1,
      kind: "stall-suspected",
      eventId: "stall-suspected:run-stall:w3",
      runId: "run-stall",
      timestamp: 3000,
    });
    expect(events[0].evidence.map((e) => e.criterion)).toContain("repeated-error-signature");
  });

  it("obs_detect_stall stays fail-safe on empty windows (returns [])", async () => {
    const tools = makeTools();
    const detect = tools.get("obs_detect_stall")!;
    const events = await detect.execute("id-1", { input: { runId: "empty-run", windows: [] } });
    expect(events).toEqual([]);
  });

  it("obs_evaluate_budget returns an exceeded event with actual/limit/ratio", async () => {
    const tools = makeTools();
    const evaluate = tools.get("obs_evaluate_budget")!;
    const event = await evaluate.execute("id-1", {
      runId: "run-budget",
      usage: { tokens: 150, wallClockMs: 1000 },
      budget: { tokens: 100, wallClockMs: 2000 },
      at: 1_790_000_000_000,
    });

    expect(event).toMatchObject({
      schemaVersion: 1,
      kind: "budget-exceeded",
      runId: "run-budget",
      timestamp: 1_790_000_000_000,
      exceeded: [{ dimension: "tokens", limit: 100, actual: 150, ratio: 1.5 }],
      usage: { tokens: 150, wallClockMs: 1000 },
      budget: { tokens: 100, wallClockMs: 2000 },
    });
  });

  it("negative probe: obs_evaluate_budget with no declared limit returns null (never zero/ratio)", async () => {
    const tools = makeTools();
    const evaluate = tools.get("obs_evaluate_budget")!;
    const undeclared = await evaluate.execute("id-1", {
      runId: "run-budget",
      usage: { tokens: 999_999 },
      budget: {},
      at: 1_790_000_000_000,
    });
    expect(undeclared).toBeNull();

    const underLimit = await evaluate.execute("id-2", {
      runId: "run-budget",
      usage: { tokens: 50 },
      budget: { tokens: 100 },
      at: 1_790_000_000_000,
    });
    expect(underLimit).toBeNull();
  });

  it("obs_process_events reads an empty / missing stream as [] (never an error, never null)", async () => {
    const tools = makeTools();
    const readEvents = tools.get("obs_process_events")!;
    const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), "claw-obs-empty-"));
    tempDirs.push(emptyRoot);

    const missing = await readEvents.execute("id-1", { projectRoot: emptyRoot });
    expect(missing).toEqual([]);

    const emptyFile = path.join(emptyRoot, "empty.jsonl");
    fs.writeFileSync(emptyFile, "", "utf8");
    const empty = await readEvents.execute("id-2", { projectRoot: emptyRoot, streamPath: emptyFile });
    expect(empty).toEqual([]);
  });

  it("obs_process_events reads appended events via <projectRoot>/.claw-obs/process-events.jsonl", async () => {
    const tools = makeTools();
    const readEvents = tools.get("obs_process_events")!;
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "claw-obs-read-"));
    tempDirs.push(root);
    const stream = defaultProcessEventStreamPath(root);
    const events: ProcessEvent[] = [
      { schemaVersion: 1, kind: "stall-suspected", eventId: "e1" } as ProcessEvent,
      { schemaVersion: 1, kind: "budget-exceeded", eventId: "e2" } as ProcessEvent,
    ];
    expect(appendProcessEvents(stream, events)).toEqual({ ok: true, written: 2 });

    const read = (await readEvents.execute("id-1", { projectRoot: root })) as Array<{ eventId: string }>;
    expect(read.map((e) => e.eventId)).toEqual(["e1", "e2"]);
  });

  it("obs_behavior_metrics maps ToolCallRecord fields and returns per-window metrics", async () => {
    const tools = makeTools();
    const behavior = tools.get("obs_behavior_metrics")!;
    const metrics = (await behavior.execute("id-1", {
      records: [
        { tool: "read", timestamp: 0, substage: "impl" },
        { tool: "edit", target: "a.ts", timestamp: 1000, substage: "impl" },
        { tool: "vitest", timestamp: 2000, substage: "impl" },
      ],
    })) as Array<Record<string, unknown>>;

    expect(metrics).toHaveLength(1);
    expect(metrics[0]).toMatchObject({
      substage: "impl",
      window: { start: 0, end: 2000, durationMs: 2000 },
      counts: { read: 1, write: 1, verify: 1, unknown: 0, total: 3 },
      explorationRatio: 0.333,
      repeatEditRatio: 0,
      verifyCount: 1,
      verifyDensity: 30,
      insufficientData: false,
    });
  });

  it("obs_detect_snowball maps records + ruleIdSuffix and returns composite alert events", async () => {
    const tools = makeTools();
    const snowball = tools.get("obs_detect_snowball")!;
    const base = 1_700_000_000_000;
    const records = [
      { tool: "edit", target: "a.ts", timestamp: base, substage: "w" },
      { tool: "edit", target: "a.ts", timestamp: base + 1, substage: "w" },
      { tool: "edit", target: "b.ts", timestamp: base + 2, substage: "w" },
      { tool: "edit", target: "b.ts", timestamp: base + 3, substage: "w" },
      { tool: "edit", target: "c.ts", timestamp: base + 4, substage: "w" },
    ];
    const fired = (await snowball.execute("id-1", {
      records,
      ruleIdSuffix: "w",
    })) as Array<{ ruleId: string; readings: Record<string, number> }>;

    expect(fired).toHaveLength(1);
    expect(fired[0].ruleId).toBe("snowball-early-warning:w");
    expect(fired[0].readings.repeatEditRatio).toBe(0.4);
    expect(fired[0].readings.verifyDensity).toBe(0);

    const silent = await snowball.execute("id-2", { records: [] });
    expect(silent).toEqual([]);
  });
});