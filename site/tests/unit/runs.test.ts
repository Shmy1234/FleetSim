import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeBottlenecks, waitsPerTick } from "@/lib/bottlenecks";
import { completionRate, findRun, normalizeTrace, pairOf, RUNS, type RawTrace } from "@/lib/runs";
import { completedSeries, meanBy, sampled } from "@/lib/series";
import { brief, chooseRun, stubAnswer } from "@/server/ai/copilot";
import { gridEntries, runId } from "../../scripts/build-runs.mjs";

const load = (id: string) => normalizeTrace((JSON.parse(readFileSync(`data/runs/${id}.json`, "utf8")) as { trace: RawTrace }).trace);

describe("run library", () => {
  it("covers the whole seeded grid", () => {
    const entries = gridEntries();
    expect(entries).toHaveLength(36);
    expect(new Set(RUNS.map((run) => run.id))).toEqual(new Set(entries.map(runId)));
  });
  it("pairs each run with the other planner", () => {
    const run = findRun("local-r8-f10-s1")!;
    expect(pairOf(run)?.id).toBe("global-r8-f10-s1");
    expect(completionRate(run.metrics)).toBeGreaterThan(0);
  });
  it("averages over seeds", () => {
    const values = RUNS.filter((r) => r.planner === "local" && r.robots === 4 && r.failures === 0).map((r) => r.metrics.tasks_completed);
    expect(meanBy("local", 4, 0, (r) => r.metrics.tasks_completed)).toBeCloseTo(values.reduce((a, b) => a + b, 0) / values.length, 1);
  });
});

describe("bottlenecks", () => {
  const trace = load("local-r8-f10-s1");
  it("agrees with the per-tick wait count", () => {
    const result = analyzeBottlenecks(trace);
    expect(result.totalWaits).toBe(waitsPerTick(trace).reduce((a, b) => a + b, 0));
    expect(result.hotCells.length).toBeLessThanOrEqual(3);
    const waits = result.hotCells.map((cell) => cell.waits);
    expect([...waits].sort((a, b) => b - a)).toEqual(waits);
    if (result.peak) expect(result.peak.end).toBeLessThanOrEqual(trace.frames.length);
  });
  it("samples series down and keeps the last point", () => {
    const series = completedSeries(trace);
    expect(series.at(-1)).toBe(trace.frames.at(-1)!.completed);
    expect(sampled([0, 1, 2, 3, 4, 5, 6], 5)).toEqual([0, 5, 6]);
  });
});

describe("copilot briefing", () => {
  it("maps a question to a run and cites pages", () => {
    const chosen = chooseRun("why do 8 robots with 10 failures stall", null);
    expect(chosen.run.id).toBe("local-r8-f10-s1");
    const result = brief("why do 8 robots with 10 failures stall", null, { run: load(chosen.run.id), pair: load("global-r8-f10-s1") });
    expect(result.citations.length).toBeGreaterThan(0);
    expect(result.citations.every((citation) => citation.href.startsWith("/app/"))).toBe(true);
    expect(stubAnswer(result)).toContain("[1]");
  });
  it("keeps the run in context when the question names none", () => {
    expect(chooseRun("where is the bottleneck?", "global-r12-f5-s2").run.id).toBe("global-r12-f5-s2");
  });
});
