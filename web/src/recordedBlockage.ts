import type { Cell, Frame, Trace } from "./data";

const LEAD_TICKS = 5;
const TRAIL_TICKS = 8;

export interface RecordedBlockage {
  cell: Cell;
  before: number;
  blocked: number;
  cleared: number;
  robot: number | null;
}

function distance(from: Cell, to: Cell): number {
  return Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]);
}

function nearestMovingRobot(frames: Frame[], cell: Cell): number | null {
  let nearest: number | null = null;
  let closest = Infinity;
  frames[0]?.robots.forEach(({ position }, index) => {
    const positions = frames.flatMap((frame) => {
      const robot = frame.robots[index];
      return robot ? [robot.position] : [];
    });
    if (positions.every((point) => distance(point, position) === 0)) return;
    const proximity = Math.min(...positions.map((point) => distance(point, cell)));
    if (proximity >= closest) return;
    closest = proximity;
    nearest = index;
  });
  return nearest;
}

export function recordedBlockage(trace: Trace): RecordedBlockage | null {
  for (const failure of trace.failures) {
    if (failure.kind !== "blocked_aisle") continue;
    const { cell } = failure;
    const isBlocked = (frame: Frame) => frame.blocked.some((point) => distance(point, cell) === 0);
    const blocked = trace.frames.findIndex((frame, index, frames) => {
      const previous = frames[index - 1];
      return (
        previous &&
        frame.tick >= failure.start &&
        frame.tick <= failure.start + failure.duration &&
        isBlocked(frame) &&
        !isBlocked(previous)
      );
    });
    if (blocked < 1) continue;
    const cleared = trace.frames.findIndex((frame, index) => index > blocked && !isBlocked(frame));
    if (cleared < 0) continue;
    const before = Math.max(0, blocked - LEAD_TICKS);
    const robot = nearestMovingRobot(trace.frames.slice(before, blocked + LEAD_TICKS + 1), cell);
    return { cell, before, blocked, cleared, robot };
  }
  return null;
}

export function recordedTrail(trace: Trace, tick: number, robot: number): Cell[] {
  return trace.frames.slice(Math.max(0, tick - TRAIL_TICKS), tick + 1).flatMap((frame) => {
    const entry = frame.robots[robot];
    return entry ? [entry.position] : [];
  });
}
