import { waitsPerTick } from "./bottlenecks";
import { RUNS, type Planner, type RunSummary, type Trace } from "./runs";

export const STEP = 5;

export function sampled<T>(values: T[], step = STEP): T[] {
  return values.filter((_, index) => index % step === 0 || index === values.length - 1);
}

export function completedSeries(trace: Trace): number[] {
  return sampled(trace.frames.map((frame) => frame.completed));
}

export function waitsSeries(trace: Trace, window = 10): number[] {
  const waits = waitsPerTick(trace);
  const rolling = waits.map((_, index) => waits.slice(Math.max(0, index - window + 1), index + 1).reduce((sum, value) => sum + value, 0));
  return sampled(rolling);
}

export function tickAxis(trace: Trace): number[] {
  return sampled(trace.frames.map((frame) => frame.tick));
}

export function meanBy(planner: Planner, robots: number, failures: number, pick: (run: RunSummary) => number, runs: RunSummary[] = RUNS): number {
  const matches = runs.filter((run) => run.planner === planner && run.robots === robots && run.failures === failures);
  if (matches.length === 0) return 0;
  return Math.round((matches.reduce((sum, run) => sum + pick(run), 0) / matches.length) * 10) / 10;
}
