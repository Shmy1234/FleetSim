import type { Cell, FailureEvent, Trace } from "./runs";

export type HotCell = { cell: Cell; waits: number; firstTick: number; lastTick: number };
export type Window = { start: number; end: number; waits: number };
export type Stall = { start: number; end: number };
export type Bottlenecks = { totalWaits: number; hotCells: HotCell[]; peak: Window | null; longestStall: Stall | null; failuresInPeak: FailureEvent[]; brokenNearHot: FailureEvent[] };

function key(cell: Cell): string {
  return `${cell[0]},${cell[1]}`;
}

export function waitsPerTick(trace: Trace): number[] {
  const counts: number[] = [];
  for (let index = 1; index < trace.frames.length; index += 1) {
    const before = trace.frames[index - 1]!;
    const after = trace.frames[index]!;
    let waits = 0;
    after.robots.forEach((robot, robotIndex) => {
      const previous = before.robots[robotIndex];
      if (!previous || robot.broken || robot.goal === null) return;
      if (previous.position[0] === robot.position[0] && previous.position[1] === robot.position[1]) waits += 1;
    });
    counts.push(waits);
  }
  return counts;
}

export function analyzeBottlenecks(trace: Trace, windowSize = 20): Bottlenecks {
  const cells = new Map<string, HotCell>();
  let totalWaits = 0;
  for (let index = 1; index < trace.frames.length; index += 1) {
    const before = trace.frames[index - 1]!;
    const after = trace.frames[index]!;
    after.robots.forEach((robot, robotIndex) => {
      const previous = before.robots[robotIndex];
      if (!previous || robot.broken || robot.goal === null) return;
      if (previous.position[0] !== robot.position[0] || previous.position[1] !== robot.position[1]) return;
      totalWaits += 1;
      const found = cells.get(key(robot.position));
      if (found) {
        found.waits += 1;
        found.lastTick = after.tick;
      } else cells.set(key(robot.position), { cell: robot.position, waits: 1, firstTick: after.tick, lastTick: after.tick });
    });
  }
  const hotCells = [...cells.values()].sort((a, b) => b.waits - a.waits || a.firstTick - b.firstTick).slice(0, 3);
  const perTick = waitsPerTick(trace);
  let peak: Window | null = null;
  let running = 0;
  for (let index = 0; index < perTick.length; index += 1) {
    running += perTick[index]!;
    if (index >= windowSize) running -= perTick[index - windowSize]!;
    if (index >= windowSize - 1 && running > 0 && (!peak || running > peak.waits)) {
      peak = { start: index - windowSize + 2, end: index + 1, waits: running };
    }
  }
  let longestStall: Stall | null = null;
  let stallStart = 0;
  for (let index = 1; index < trace.frames.length; index += 1) {
    const frame = trace.frames[index]!;
    if (frame.completed > trace.frames[stallStart]!.completed || index === trace.frames.length - 1) {
      const end = trace.frames[index]!.tick;
      const start = trace.frames[stallStart]!.tick;
      if (!longestStall || end - start > longestStall.end - longestStall.start) longestStall = { start, end };
      stallStart = index;
    }
  }
  const failuresInPeak = peak ? trace.failures.filter((failure) => failure.start <= peak.end && failure.start + failure.duration >= peak.start) : [];
  const brokenNearHot = trace.failures.filter(
    (failure) => failure.kind !== "slowed" && hotCells.some((hot) => Math.abs(hot.cell[0] - failure.cell[0]) + Math.abs(hot.cell[1] - failure.cell[1]) <= 1),
  );
  return { totalWaits, hotCells, peak, longestStall, failuresInPeak, brokenNearHot };
}
