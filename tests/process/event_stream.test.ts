/** claw-obs v2.6.0 — local JSONL process-event stream (collector boundary). */
import { describe, it, expect, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  appendProcessEvents,
  defaultProcessEventStreamPath,
} from "../../src/process/event_stream";
import { detectStall, stallSuspectedEvent } from "../../src/process/stall";
import { evaluateBudget } from "../../src/process/budget";
import type { ProcessEvent } from "../../src/process/event_stream";

const tempDirs: string[] = [];
function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "claw-obs-events-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

function sampleEvents(): ProcessEvent[] {
  const finding = detectStall({
    runId: "run-stream",
    windows: [
      { id: "w1", substage: "impl", start: 0, end: 1000, errorSignatures: ["E"] },
      { id: "w2", substage: "impl", start: 1000, end: 2000, errorSignatures: ["E"] },
      { id: "w3", substage: "impl", start: 2000, end: 3000, errorSignatures: ["E"] },
    ],
  })[0];
  const budget = evaluateBudget(
    "run-stream",
    { tokens: 150 },
    { tokens: 100 },
    3000
  );
  return [stallSuspectedEvent(finding), budget!];
}

describe("process event stream", () => {
  it("default path lives under <root>/.claw-obs/process-events.jsonl", () => {
    expect(defaultProcessEventStreamPath("/tmp/project")).toBe(
      path.join("/tmp/project", ".claw-obs", "process-events.jsonl")
    );
  });

  it("appends events as one JSONL line each (schema additive)", () => {
    const stream = path.join(tempDir(), "nested", "process-events.jsonl");
    const result = appendProcessEvents(stream, sampleEvents());

    expect(result).toEqual({ ok: true, written: 2 });
    const lines = fs.readFileSync(stream, "utf-8").trim().split("\n");
    expect(lines).toHaveLength(2);
    const parsed = lines.map((line) => JSON.parse(line));
    expect(parsed.map((entry) => entry.kind)).toEqual(["stall-suspected", "budget-exceeded"]);
    expect(parsed.every((entry) => entry.schemaVersion === 1)).toBe(true);
  });

  it("append-only: existing lines and sibling jsonl files are never rewritten", () => {
    const dir = tempDir();
    const stream = path.join(dir, "process-events.jsonl");
    const other = path.join(dir, "behavior-vectors.jsonl");
    const seed = '{"legacy":true}\n';
    fs.writeFileSync(stream, seed, "utf-8");
    fs.writeFileSync(other, '{"untouched":1}\n', "utf-8");
    const otherBefore = fs.readFileSync(other);

    appendProcessEvents(stream, sampleEvents());

    const after = fs.readFileSync(stream);
    expect(after.subarray(0, Buffer.byteLength(seed)).toString("utf-8")).toBe(seed);
    expect(fs.readFileSync(other).equals(otherBefore)).toBe(true);
  });

  it("empty batch is a no-op — no file is created (unset-budget equivalence)", () => {
    const stream = path.join(tempDir(), "process-events.jsonl");
    expect(appendProcessEvents(stream, [])).toEqual({ ok: true, written: 0 });
    expect(fs.existsSync(stream)).toBe(false);
  });

  it("I/O failure is returned, never thrown", () => {
    const dir = tempDir();
    const blocker = path.join(dir, "blocker");
    fs.writeFileSync(blocker, "not a directory", "utf-8");

    const result = appendProcessEvents(path.join(blocker, "child.jsonl"), sampleEvents());

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("append failed");
  });

  it("serialization failure is returned, never thrown", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const result = appendProcessEvents(
      path.join(tempDir(), "process-events.jsonl"),
      [circular as unknown as ProcessEvent]
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("serialize failed");
  });
});
