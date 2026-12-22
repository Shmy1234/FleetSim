import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { benchFixture } from "../web/src/fixtures";
import { DEMO_USAGE } from "./demo.mjs";
import { benchmarkReport } from "./report.mjs";

describe("report CLI entrypoint", () => {
  const script = resolve("tools", "report.mjs");

  it("exits with usage guidance when no benchmark file is supplied", () => {
    const noArgs = spawnSync(process.execPath, [script], { encoding: "utf8" });
    expect(noArgs.status).toBe(1);
    expect(noArgs.stderr).toContain("Usage: node tools/report.mjs <bench.json>");
  });

  it("prints Markdown for a valid benchmark file", () => {
    const dir = mkdtempSync(join(tmpdir(), "fleetsim-report-cli-"));
    const file = join(dir, "bench.json");
    writeFileSync(file, JSON.stringify(benchFixture));
    const ok = spawnSync(process.execPath, [script, file], { encoding: "utf8" });
    expect(ok.status).toBe(0);
    expect(ok.stdout).toBe(benchmarkReport(benchFixture));
  });
});

describe("demo CLI entrypoint", () => {
  const script = resolve("tools", "demo.mjs");

  it("prints help text and exits zero on --help", () => {
    const result = spawnSync(process.execPath, [script, "--help"], { encoding: "utf8" });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(DEMO_USAGE);
  });

  it("exits non-zero with a clear error for unknown flags", () => {
    const result = spawnSync(process.execPath, [script, "--invalid"], { encoding: "utf8" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Unknown option "--invalid"');
  });
});
