/** claw-obs v2.6.0 — local process-event stream (collector / I/O boundary).
 *
 * The only module in src/process/ that touches the filesystem. Events are
 * appended to a JSONL file owned by claw-obs (default:
 * `<projectRoot>/.claw-obs/process-events.jsonl`). Append-only: one
 * `appendFileSync` call per batch (O_APPEND, no read-modify-write, existing
 * lines never rewritten). Empty batches do not create the file — a run with
 * no declared budget stays byte-identical to v2.5.0 behaviour.
 *
 * Collector failures are returned, never thrown: observation must not block
 * a pipeline (same discipline as devclaw's risk-assessment sidecar).
 */

import * as fs from "fs";
import * as path from "path";

import type { BudgetExceededEvent } from "./budget";
import type { StallSuspectedEvent } from "./stall";

export type ProcessEvent = StallSuspectedEvent | BudgetExceededEvent;

export const PROCESS_EVENT_STREAM_DIR = ".claw-obs";
export const PROCESS_EVENT_STREAM_FILE = "process-events.jsonl";

export type AppendResult =
  | { readonly ok: true; readonly written: number }
  | { readonly ok: false; readonly written: 0; readonly reason: string };

/** Default claw-obs-owned stream location for a project root. */
export function defaultProcessEventStreamPath(projectRoot: string): string {
  return path.join(projectRoot, PROCESS_EVENT_STREAM_DIR, PROCESS_EVENT_STREAM_FILE);
}

/**
 * Read events from a JSONL stream (read-only counterpart of appendProcessEvents,
 * exposed through the `obs_process_events` tool — v11.8.0 WI-10).
 *
 * Fail-safe by contract: a missing, empty or unreadable stream returns `[]` —
 * never an error, never `null`. Blank lines are skipped; a malformed line is
 * skipped rather than allowed to fail the whole read (observation must never
 * block a pipeline). Existing file contents are never modified.
 */
export function readProcessEvents(streamPath: string): ProcessEvent[] {
  if (typeof streamPath !== "string" || streamPath.trim() === "") return [];
  let raw: string;
  try {
    raw = fs.readFileSync(streamPath, "utf-8");
  } catch {
    return [];
  }
  const events: ProcessEvent[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "") continue;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        events.push(parsed as ProcessEvent);
      }
    } catch {
      // malformed line: skip — one bad line never blocks the readable ones
    }
  }
  return events;
}

/**
 * Append events as JSONL. Returns `{ ok: true, written: 0 }` for an empty
 * batch without touching the filesystem. Any I/O or serialization failure is
 * caught and reported — never thrown.
 */
export function appendProcessEvents(
  streamPath: string,
  events: readonly ProcessEvent[]
): AppendResult {
  if (typeof streamPath !== "string" || streamPath.trim() === "") {
    return { ok: false, written: 0, reason: "streamPath is empty" };
  }
  if (!Array.isArray(events) || events.length === 0) {
    return { ok: true, written: 0 };
  }

  let payload: string;
  try {
    payload = `${events.map((event) => JSON.stringify(event)).join("\n")}\n`;
  } catch (error) {
    return { ok: false, written: 0, reason: `serialize failed: ${String(error)}` };
  }

  try {
    fs.mkdirSync(path.dirname(streamPath), { recursive: true });
    fs.appendFileSync(streamPath, payload, "utf-8");
    return { ok: true, written: events.length };
  } catch (error) {
    return { ok: false, written: 0, reason: `append failed: ${String(error)}` };
  }
}
