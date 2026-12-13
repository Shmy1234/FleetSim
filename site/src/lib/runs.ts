import index from "../../data/runs/index.json";

export type Planner = "local" | "global";
export type Cell = readonly [number, number];
export type RobotMode = "idle" | "to_pickup" | "to_dropoff" | "returning";

export type Metrics = {
  label: string;
  ticks: number;
  tasks_generated: number;
  tasks_completed: number;
  vertex_collisions: number;
  edge_collisions: number;
  deadlocks: number;
  failures_applied: number;
  replan_events: number;
  robots_replanned: number;
  search_expansions: number;
  wait_ticks: number;
};

export type RunSummary = {
  id: string;
  planner: Planner;
  robots: number;
  failures: number;
  seed: number;
  ticks: number;
  label: string;
  command: string;
  metrics: Metrics;
};

export type RawRobot = { p: [number, number]; m: RobotMode; b: number; s: number; g: [number, number] | null };
export type RawFrame = { t: number; robots: RawRobot[]; blocked: [number, number][]; completed: number; deadlocks: number; replanned: number; collisions: number; expansions: number };
export type FailureEvent = { kind: "breakdown" | "blocked_aisle" | "slowed"; start: number; duration: number; robot: number; cell: Cell };
export type RawTrace = { label: string; planner: Planner; seed: number; width: number; height: number; walls: [number, number][]; failures: FailureEvent[]; frames: RawFrame[] };

export type RobotState = { position: Cell; mode: RobotMode; broken: boolean; slowed: boolean; goal: Cell | null };
export type Frame = { tick: number; robots: RobotState[]; blocked: Cell[]; completed: number; deadlocks: number; replanned: number; collisions: number; expansions: number };
export type Trace = { planner: Planner; seed: number; width: number; height: number; walls: Cell[]; failures: FailureEvent[]; frames: Frame[] };

export const runIndex = index as unknown as { label: string; map: string; grid: { planners: Planner[]; robots: number[]; failures: number[]; seeds: number[]; ticks: number }; runs: RunSummary[] };
export const RUNS: RunSummary[] = runIndex.runs;
export const GRID = runIndex.grid;

export const plannerLabel: Record<Planner, string> = { local: "Local repair", global: "Global replanning" };

export const modeLabels: Record<RobotMode, string> = { to_pickup: "To pickup", to_dropoff: "To dropoff", returning: "Returning home", idle: "Idle" };

export function findRun(id: string): RunSummary | undefined {
  return RUNS.find((run) => run.id === id);
}

export function pairOf(run: RunSummary, runs: RunSummary[] = RUNS): RunSummary | undefined {
  return runs.find((other) => other.planner !== run.planner && other.robots === run.robots && other.failures === run.failures && other.seed === run.seed);
}

export function runTitle(run: Pick<RunSummary, "planner" | "robots" | "failures" | "seed">): string {
  return `${plannerLabel[run.planner]}, ${run.robots} robots, ${run.failures} failures, seed ${run.seed}`;
}

export function completionRate(metrics: Metrics): number {
  return metrics.tasks_generated === 0 ? 0 : metrics.tasks_completed / metrics.tasks_generated;
}

export function normalizeTrace(raw: RawTrace): Trace {
  return {
    planner: raw.planner,
    seed: raw.seed,
    width: raw.width,
    height: raw.height,
    walls: raw.walls,
    failures: raw.failures,
    frames: raw.frames.map((frame) => ({
      tick: frame.t,
      robots: frame.robots.map((robot) => ({ position: robot.p, mode: robot.m, broken: robot.b === 1, slowed: robot.s === 1, goal: robot.g })),
      blocked: frame.blocked,
      completed: frame.completed,
      deadlocks: frame.deadlocks,
      replanned: frame.replanned,
      collisions: frame.collisions,
      expansions: frame.expansions,
    })),
  };
}
