export const traceFixture = {
  label: "simulated",
  planner: "local",
  seed: 7,
  width: 3,
  height: 2,
  walls: [[1, 0]],
  failures: [{ kind: "blocked_aisle", start: 1, duration: 5, robot: -1, cell: [2, 1] }],
  frames: [
    {
      t: 0,
      robots: [{ p: [0, 0], m: "to_pickup", b: 0, s: 0, g: [2, 0] }],
      blocked: [],
      completed: 0,
      deadlocks: 0,
      replanned: 1,
      collisions: 0,
      expansions: 12,
    },
    {
      t: 1,
      robots: [{ p: [0, 1], m: "to_pickup", b: 0, s: 1, g: [2, 0] }],
      blocked: [[2, 1]],
      completed: 0,
      deadlocks: 0,
      replanned: 2,
      collisions: 0,
      expansions: 30,
    },
  ],
};

export const manifestFixture = {
  traces: [{ id: "local-7", planner: "local", seed: 7, file: "trace-local-7.json" }],
  bench: "bench.json",
};

function benchRun(planner: string, seed: number, completed: number, replanned: number) {
  return {
    planner,
    seed,
    wall_ms: 10 + seed,
    metrics: {
      label: "simulated",
      ticks: 100,
      tasks_generated: 25,
      tasks_completed: completed,
      vertex_collisions: 0,
      edge_collisions: 0,
      deadlocks: 0,
      failures_applied: 2,
      replan_events: 5,
      robots_replanned: replanned,
      search_expansions: 1000,
      wait_ticks: 40,
    },
  };
}

export const benchFixture = {
  label: "simulated",
  wall_ms_label: "measured",
  map: "warehouse 16x11",
  robots: 6,
  ticks: 100,
  failures: 2,
  interval: 4,
  seeds: 2,
  runs: [
    benchRun("local", 1, 10, 20),
    benchRun("global", 1, 9, 50),
    benchRun("local", 2, 12, 24),
    benchRun("global", 2, 12, 60),
  ],
};
