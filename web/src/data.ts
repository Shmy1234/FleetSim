export type Cell = readonly [number, number];

export type RobotMode = "idle" | "to_pickup" | "to_dropoff" | "returning";

export interface RobotState {
  position: Cell;
  mode: RobotMode;
  broken: boolean;
  slowed: boolean;
  goal: Cell | null;
}

export interface Frame {
  tick: number;
  robots: RobotState[];
  blocked: Cell[];
  completed: number;
  deadlocks: number;
  replanned: number;
  collisions: number;
  expansions: number;
}

export interface FailureEvent {
  kind: "breakdown" | "blocked_aisle" | "slowed";
  start: number;
  duration: number;
  robot: number;
  cell: Cell;
}

export interface Trace {
  planner: string;
  seed: number;
  width: number;
  height: number;
  walls: Cell[];
  failures: FailureEvent[];
  frames: Frame[];
}

export interface TraceEntry {
  id: string;
  planner: string;
  seed: number;
  file: string;
}

export interface Manifest {
  traces: TraceEntry[];
  bench: string | null;
}

export interface BenchRun {
  planner: string;
  seed: number;
  wallMs: number;
  tasksCompleted: number;
  deadlocks: number;
  robotsReplanned: number;
  searchExpansions: number;
  waitTicks: number;
  collisions: number;
}

export interface Bench {
  robots: number;
  ticks: number;
  failures: number;
  seeds: number;
  runs: BenchRun[];
}

export class DataError extends Error {}

type Json = Record<string, unknown>;

function record(value: unknown, what: string): Json {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new DataError(`${what} is not an object`);
  }
  return value as Json;
}

function list(value: unknown, what: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new DataError(`${what} is not a list`);
  }
  return value;
}

function num(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new DataError(`${what} is not a number`);
  }
  return value;
}

function text(value: unknown, what: string): string {
  if (typeof value !== "string") {
    throw new DataError(`${what} is not text`);
  }
  return value;
}

function cell(value: unknown, what: string): Cell {
  const pair = list(value, what);
  if (pair.length !== 2) {
    throw new DataError(`${what} is not a cell`);
  }
  return [num(pair[0], what), num(pair[1], what)];
}

const MODES: readonly RobotMode[] = ["idle", "to_pickup", "to_dropoff", "returning"];
const FAILURE_KINDS: readonly FailureEvent["kind"][] = ["breakdown", "blocked_aisle", "slowed"];

function oneOf<T extends string>(value: unknown, options: readonly T[], what: string): T {
  const candidate = text(value, what);
  const found = options.find((option) => option === candidate);
  if (found === undefined) {
    throw new DataError(`${what} has unknown value ${candidate}`);
  }
  return found;
}

function parseRobot(value: unknown): RobotState {
  const robot = record(value, "robot");
  return {
    position: cell(robot.p, "robot position"),
    mode: oneOf(robot.m, MODES, "robot mode"),
    broken: num(robot.b, "robot broken") === 1,
    slowed: num(robot.s, "robot slowed") === 1,
    goal: robot.g === null ? null : cell(robot.g, "robot goal"),
  };
}

function parseFrame(value: unknown): Frame {
  const frame = record(value, "frame");
  return {
    tick: num(frame.t, "frame tick"),
    robots: list(frame.robots, "robots").map(parseRobot),
    blocked: list(frame.blocked, "blocked").map((entry) => cell(entry, "blocked cell")),
    completed: num(frame.completed, "completed"),
    deadlocks: num(frame.deadlocks, "deadlocks"),
    replanned: num(frame.replanned, "replanned"),
    collisions: num(frame.collisions, "collisions"),
    expansions: num(frame.expansions, "expansions"),
  };
}

function parseFailure(value: unknown): FailureEvent {
  const failure = record(value, "failure");
  return {
    kind: oneOf(failure.kind, FAILURE_KINDS, "failure kind"),
    start: num(failure.start, "failure start"),
    duration: num(failure.duration, "failure duration"),
    robot: num(failure.robot, "failure robot"),
    cell: cell(failure.cell, "failure cell"),
  };
}

export function parseTrace(value: unknown): Trace {
  const trace = record(value, "trace");
  const frames = list(trace.frames, "frames").map(parseFrame);
  if (frames.length === 0) {
    throw new DataError("trace has no frames");
  }
  return {
    planner: text(trace.planner, "planner"),
    seed: num(trace.seed, "seed"),
    width: num(trace.width, "width"),
    height: num(trace.height, "height"),
    walls: list(trace.walls, "walls").map((entry) => cell(entry, "wall")),
    failures: list(trace.failures, "failures").map(parseFailure),
    frames,
  };
}

function parseEntry(value: unknown): TraceEntry {
  const entry = record(value, "trace entry");
  return {
    id: text(entry.id, "trace id"),
    planner: text(entry.planner, "trace planner"),
    seed: num(entry.seed, "trace seed"),
    file: text(entry.file, "trace file"),
  };
}

export function parseManifest(value: unknown): Manifest {
  const manifest = record(value, "manifest");
  return {
    traces: list(manifest.traces, "traces").map(parseEntry),
    bench: manifest.bench === null ? null : text(manifest.bench, "bench"),
  };
}

function parseBenchRun(value: unknown): BenchRun {
  const run = record(value, "run");
  const metrics = record(run.metrics, "run metrics");
  return {
    planner: text(run.planner, "run planner"),
    seed: num(run.seed, "run seed"),
    wallMs: num(run.wall_ms, "wall ms"),
    tasksCompleted: num(metrics.tasks_completed, "tasks completed"),
    deadlocks: num(metrics.deadlocks, "deadlocks"),
    robotsReplanned: num(metrics.robots_replanned, "robots replanned"),
    searchExpansions: num(metrics.search_expansions, "search expansions"),
    waitTicks: num(metrics.wait_ticks, "wait ticks"),
    collisions:
      num(metrics.vertex_collisions, "vertex collisions") +
      num(metrics.edge_collisions, "edge collisions"),
  };
}

export function parseBench(value: unknown): Bench {
  const bench = record(value, "bench");
  return {
    robots: num(bench.robots, "bench robots"),
    ticks: num(bench.ticks, "bench ticks"),
    failures: num(bench.failures, "bench failures"),
    seeds: num(bench.seeds, "bench seeds"),
    runs: list(bench.runs, "bench runs").map(parseBenchRun),
  };
}

export type Fetcher = (url: string) => Promise<Response>;

export class MissingDataError extends Error {}

export async function fetchJson(fetcher: Fetcher, url: string): Promise<unknown> {
  const response = await fetcher(url);
  if (response.status === 404) {
    throw new MissingDataError(`${url} not found`);
  }
  if (!response.ok) {
    throw new DataError(`${url} returned ${response.status}`);
  }
  if (response.headers.get("content-type")?.includes("text/html")) {
    throw new MissingDataError(`${url} resolved to the hosting fallback`);
  }
  try {
    return await response.json();
  } catch {
    throw new DataError(`${url} is not valid JSON. Regenerate the demo data and retry.`);
  }
}
