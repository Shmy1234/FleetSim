import { describe, expect, it } from "vitest";
import { mapToRun, parseScenario } from "@/lib/scenario";

describe("parseScenario", () => {
  it("reads number words, failures and planner", () => {
    expect(parseScenario("Twelve robots with 10 failures using global replanning")).toEqual({ robots: 12, failures: 10, planner: "global", compare: false });
  });
  it("understands fleet and intensity words", () => {
    const draft = parseScenario("a small fleet with no failures");
    expect(draft.robots).toBe(4);
    expect(draft.failures).toBe(0);
  });
  it("flags comparisons", () => {
    expect(parseScenario("local vs global with heavy failures").compare).toBe(true);
  });
});

describe("mapToRun", () => {
  it("snaps to the nearest seeded run and reports assumptions", () => {
    const mapping = mapToRun(parseScenario("seven robots and three failures"));
    expect(mapping.run.robots).toBe(8);
    expect(mapping.run.failures).toBe(5);
    expect(mapping.run.planner).toBe("local");
    expect(mapping.assumed).toContain("local repair");
    expect(mapping.adjusted.length).toBeGreaterThan(0);
  });
  it("uses defaults for an empty draft", () => {
    expect(mapToRun({ compare: false }).run.id).toBe("local-r8-f5-s1");
  });
});
