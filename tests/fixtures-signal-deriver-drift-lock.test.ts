/**
 * Vendored snapshot drift lock — signal-deriver density (T2b, Friday 2026-09-22).
 *
 * The fixture already carries the `_note` provenance pattern (source / sourceVersion /
 * capturedFromCommit / capturedAt + sync responsibility) — promoted here as the
 * canonical metadata shape per VENDORED_CONTRACT_STANDARD.md. This test adds the
 * missing byte-level sha256 lock and asserts the metadata fields stay present.
 * Upgrade procedure: devclaw/docs/contracts/VENDORED_CONTRACT_STANDARD.md §(c).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const path = fileURLToPath(
  new URL("./fixtures/signal-deriver-density.snapshot.json", import.meta.url)
);
const bytes = readFileSync(path);
const fixture = JSON.parse(bytes.toString("utf-8")) as Record<string, unknown>;

describe("signal-deriver-density.snapshot.json — byte + metadata lock (T2b)", () => {
  it("byte sha256 matches embedded expectation", () => {
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      "442059069167e61c9ca9a3741c62a1919dc21f4d3d08353d96c7e40cd71d8164"
    );
  });

  it("_note provenance metadata stays present (canonical pattern)", () => {
    expect(typeof fixture._note).toBe("string");
    expect(fixture.source).toBe("claw-rl/src/reward/SignalDeriver.ts");
    expect(typeof fixture.sourceVersion).toBe("string");
    expect(typeof fixture.capturedFromCommit).toBe("string");
    expect(typeof fixture.capturedAt).toBe("string");
  });
});
