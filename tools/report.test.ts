import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { benchFixture } from "../web/src/fixtures";
import { benchmarkReport, readBenchFile, validatePairs } from "./report.mjs";

describe("benchmarkReport", () => {
  it("labels simulation counters and measured timing with paired sample summaries", () => {
    const report = benchmarkReport(benchFixture);
    expect(report).toContain("| Tasks completed | simulated | 11.0 +/- 1.4 | 10.5 +/- 2.1 |");
    expect(report).toContain("| Wall time (ms) | measured | 11.5 +/- 0.7 | 11.5 +/- 0.7 |");
    expect(report).toContain("2 paired seeds");
    expect(report.endsWith("\n")).toBe(true);
  });

  it("produces identical deterministic Markdown regardless of input run order", () => {
    const reversed = { ...benchFixture, runs: [...benchFixture.runs].reverse() };
    expect(benchmarkReport(reversed)).toBe(benchmarkReport(benchFixture));
  });

  it("formats single-seed and zero-failure runs with zero standard deviation", () => {
    const single = {
      ...benchFixture,
      failures: 0,
      seeds: 1,
      runs: benchFixture.runs.filter((run) => run.seed === 1),
    };
    const report = benchmarkReport(single);
    expect(report).toContain("0 scheduled failures; 1 paired seeds.");
    expect(report).toContain("| Tasks completed | simulated | 10.0 +/- 0.0 | 9.0 +/- 0.0 |");
    expect(report).toContain("| Collisions | simulated | 0.0 +/- 0.0 | 0.0 +/- 0.0 |");
  });

  it("rejects incomplete pairs rather than comparing different scenarios", () => {
    expect(() => benchmarkReport({ ...benchFixture, runs: benchFixture.runs.slice(1) })).toThrow(
      /paired/,
    );
  });

  it("rejects duplicate pairs, unknown planners, and out-of-range seeds", () => {
    const duplicate = {
      ...benchFixture,
      runs: [
        benchFixture.runs[0]!,
        benchFixture.runs[0]!,
        benchFixture.runs[2]!,
        benchFixture.runs[3]!,
      ],
    };
    expect(() => validatePairs(duplicate)).toThrow(/unique/);

    const unknownPlanner = {
      ...benchFixture,
      runs: benchFixture.runs.map((run, index) => (index === 0 ? { ...run, planner: "cbs" } : run)),
    };
    expect(() => validatePairs(unknownPlanner)).toThrow(/unique/);

    const badSeed = {
      ...benchFixture,
      runs: benchFixture.runs.map((run, index) => (index === 0 ? { ...run, seed: 9 } : run)),
    };
    expect(() => validatePairs(badSeed)).toThrow(/unique/);
  });

  it("rejects malformed root payloads, invalid metadata, and missing metrics objects", () => {
    expect(() => validatePairs(null)).toThrow(/JSON object/);
    expect(() => validatePairs([])).toThrow(/JSON object/);
    expect(() => validatePairs({ ...benchFixture, robots: 0 })).toThrow(/metadata/);
    expect(() => validatePairs({ ...benchFixture, ticks: -10 })).toThrow(/metadata/);
    expect(() => validatePairs({ ...benchFixture, failures: -1 })).toThrow(/metadata/);
    expect(() => validatePairs({ ...benchFixture, seeds: 0 })).toThrow(/positive seed count/);
    const missingMetrics = {
      ...benchFixture,
      runs: benchFixture.runs.map((run, index) => (index === 0 ? { ...run, metrics: null } : run)),
    };
    expect(() => validatePairs(missingMetrics)).toThrow(/metrics object/);
  });

  it("rejects nonfinite or negative metric values including individual collision components", () => {
    const nanWall = {
      ...benchFixture,
      runs: benchFixture.runs.map((run, index) =>
        index === 0 ? { ...run, wall_ms: Number.NaN } : run,
      ),
    };
    expect(() => benchmarkReport(nanWall)).toThrow(/finite/);

    const negativeCollision = structuredClone(benchFixture);
    negativeCollision.runs[0]!.metrics.vertex_collisions = -1;
    negativeCollision.runs[0]!.metrics.edge_collisions = 2;
    expect(() => benchmarkReport(negativeCollision)).toThrow(/finite nonnegative/);
  });
});

describe("report CLI and file reader", () => {
  const script = resolve("tools", "report.mjs");

  it("gives clear guidance when the benchmark file is missing or corrupt", () => {
    const dir = mkdtempSync(join(tmpdir(), "fleetsim-report-"));
    const missing = join(dir, "missing.json");
    expect(() => readBenchFile(missing)).toThrow(/Benchmark file not found/);

    const corrupt = join(dir, "corrupt.json");
    writeFileSync(corrupt, "{broken");
    expect(() => readBenchFile(corrupt)).toThrow(/not valid JSON/);
  });

  it("prints Markdown when run against a valid benchmark file and errors without args", () => {
    const noArgs = spawnSync(process.execPath, [script], { encoding: "utf8" });
    expect(noArgs.status).toBe(1);
    expect(noArgs.stderr).toContain("Usage: node tools/report.mjs <bench.json>");

    const dir = mkdtempSync(join(tmpdir(), "fleetsim-report-cli-"));
    const file = join(dir, "bench.json");
    writeFileSync(file, JSON.stringify(benchFixture));
    const ok = spawnSync(process.execPath, [script, file], { encoding: "utf8" });
    expect(ok.status).toBe(0);
    expect(ok.stdout).toBe(benchmarkReport(benchFixture));
  });
});
