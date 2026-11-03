// 版本位一致性断言:package.json === openclaw_plugin/openclaw.plugin.json === package-lock.json（root）
// protocol v4.3.1 要求每仓必备（防 bump 漏清点位）

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

function readJson(relPath: string): any {
  return JSON.parse(readFileSync(new URL(relPath, import.meta.url), "utf8"));
}

describe("version consistency", () => {
  it("package.json / openclaw.plugin.json / package-lock.json 版本位一致", () => {
    const pkg = readJson("../package.json");
    const plugin = readJson("../openclaw_plugin/openclaw.plugin.json");
    const lock = readJson("../package-lock.json");

    expect(plugin.version).toBe(pkg.version);
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[""].version).toBe(pkg.version);
  });
});
