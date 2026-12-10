import { describe, expect, it } from "vitest";
import { parseBench } from "./data";
import { benchFixture } from "./fixtures";
import { formatNumber, pairedDifference, summarize, summarizeByPlanner } from "./stats";

describe("summarize", () => {
  it("computes mean and sample standard deviation", () => {
    const summary = summarize([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(summary.mean).toBe(5);
    expect(summary.std).toBeCloseTo(2.138, 3);
    expect(summary.n).toBe(8);
  });

  it("handles empty and single values", () => {
    expect(summarize([])).toEqual({ mean: 0, std: 0, n: 0 });
    expect(summarize([3])).toEqual({ mean: 3, std: 0, n: 1 });
  });
});

describe("bench summaries", () => {
  const runs = parseBench(benchFixture).runs;

  it("groups by planner", () => {
    const summary = summarizeByPlanner(runs, "robotsReplanned");
    expect(summary.get("local")?.mean).toBe(22);
    expect(summary.get("global")?.mean).toBe(55);
  });

  it("pairs runs by seed", () => {
    const difference = pairedDifference(runs, "robotsReplanned", "local", "global");
    expect(difference.mean).toBe(-33);
    expect(difference.n).toBe(2);
  });
});

describe("formatNumber", () => {
  it("formats integers, fractions and thousands", () => {
    expect(formatNumber(12)).toBe("12");
    expect(formatNumber(1.25)).toBe("1.3");
    expect(formatNumber(12345.6)).toBe("12,346");
  });
});
