import { findRun, pairOf, type RunSummary } from "./runs";

export type UseCase = { id: string; title: string; run: RunSummary; outcome: string };

function must(id: string): RunSummary {
  const run = findRun(id);
  if (!run) throw new Error(`missing run ${id}`);
  return run;
}

function pair(run: RunSummary): RunSummary {
  const other = pairOf(run);
  if (!other) throw new Error(`missing pair for ${run.id}`);
  return other;
}

export function useCases(): UseCase[] {
  const aisle = must("local-r8-f10-s1");
  const aisleGlobal = pair(aisle);
  const crowd = must("global-r12-f5-s1");
  const crowdLocal = pair(crowd);
  const stall = must("local-r4-f0-s2");
  const ahead = must("global-r12-f10-s2");
  const aheadLocal = pair(ahead);
  return [
    {
      id: "blocked-aisle",
      title: "Ten failures, eight robots",
      run: aisle,
      outcome: `Local repair completed ${aisle.metrics.tasks_completed} tasks and replanned ${aisle.metrics.robots_replanned} robots; global replanning completed ${aisleGlobal.metrics.tasks_completed} and replanned ${aisleGlobal.metrics.robots_replanned}.`,
    },
    {
      id: "crowding",
      title: "Twelve robots in narrow aisles",
      run: crowd,
      outcome: `Global replanning completed ${crowd.metrics.tasks_completed} of ${crowd.metrics.tasks_generated} tasks with ${crowd.metrics.wait_ticks} wait ticks; local repair completed ${crowdLocal.metrics.tasks_completed} on the same seed.`,
    },
    {
      id: "stall",
      title: "A small fleet that stalls",
      run: stall,
      outcome: `With no failures scheduled, four robots on seed ${stall.seed} completed ${stall.metrics.tasks_completed} of ${stall.metrics.tasks_generated} tasks and waited ${stall.metrics.wait_ticks} ticks.`,
    },
    {
      id: "global-ahead",
      title: "Where global replanning came out ahead",
      run: ahead,
      outcome: `At 12 robots and 10 failures on seed ${ahead.seed}, global replanning completed ${ahead.metrics.tasks_completed} tasks to local repair's ${aheadLocal.metrics.tasks_completed}, with ${ahead.metrics.wait_ticks} wait ticks against ${aheadLocal.metrics.wait_ticks}.`,
    },
  ];
}
