import { describe, expect, it } from "vitest";
import { benchFixture } from "../web/src/fixtures";
import { benchmarkReport } from "./report.mjs";

describe("benchmarkReport", () => {
  it("labels simulation counters and measured timing with paired sample summaries", () => {
    const report = benchmarkReport(benchFixture);
    expect(report).toContain("| Tasks completed | simulated | 11.0 +/- 1.4 | 10.5 +/- 2.1 |");
    expect(report).toContain("| Wall time (ms) | measured | 11.5 +/- 0.7 | 11.5 +/- 0.7 |");
    expect(report).toContain("2 paired seeds");
  });

  it("rejects incomplete pairs rather than comparing different scenarios", () => {
    expect(() => benchmarkReport({ ...benchFixture, runs: benchFixture.runs.slice(1) })).toThrow(
      /paired/,
    );
  });

  it("rejects nonfinite or missing results", () => {
    const broken = {
      ...benchFixture,
      runs: benchFixture.runs.map((run, index) =>
        index === 0 ? { ...run, wall_ms: Number.NaN } : run,
      ),
    };
    expect(() => benchmarkReport(broken)).toThrow(/finite/);
  });
});
