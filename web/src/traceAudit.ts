import type { Cell, Frame, Trace } from "./data";

export type ViolationKind = "vertex" | "swap" | "blocked" | "wall" | "jump";

export interface Violation {
  kind: ViolationKind;
  tick: number;
  robots: number[];
  cell: Cell;
}

export interface AuditReport {
  clean: boolean;
  ticksChecked: number;
  blockedTicks: number;
  replansWhileBlocked: number;
  violations: Violation[];
}

const key = (cell: Cell): string => `${cell[0]},${cell[1]}`;

const same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];

function vertexViolations(current: Frame): Violation[] {
  const seen = new Map<string, number>();
  const found: Violation[] = [];
  current.robots.forEach((robot, index) => {
    const owner = seen.get(key(robot.position));
    if (owner === undefined) seen.set(key(robot.position), index);
    else
      found.push({
        kind: "vertex",
        tick: current.tick,
        robots: [owner, index],
        cell: robot.position,
      });
  });
  return found;
}

function swapViolations(previous: Frame, current: Frame): Violation[] {
  const found: Violation[] = [];
  const count = Math.min(previous.robots.length, current.robots.length);
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      const aBefore = previous.robots[a]?.position;
      const bBefore = previous.robots[b]?.position;
      const aAfter = current.robots[a]?.position;
      const bAfter = current.robots[b]?.position;
      if (!aBefore || !bBefore || !aAfter || !bAfter) continue;
      if (!same(aBefore, aAfter) && same(aBefore, bAfter) && same(bBefore, aAfter)) {
        found.push({ kind: "swap", tick: current.tick, robots: [a, b], cell: aAfter });
      }
    }
  }
  return found;
}

function movementViolations(previous: Frame, current: Frame): Violation[] {
  const blocked = new Set(current.blocked.map(key));
  const found: Violation[] = [];
  current.robots.forEach((robot, index) => {
    const before = previous.robots[index]?.position;
    if (before === undefined || same(before, robot.position)) return;
    const distance =
      Math.abs(before[0] - robot.position[0]) + Math.abs(before[1] - robot.position[1]);
    if (distance > 1)
      found.push({ kind: "jump", tick: current.tick, robots: [index], cell: robot.position });
    if (blocked.has(key(robot.position))) {
      found.push({ kind: "blocked", tick: current.tick, robots: [index], cell: robot.position });
    }
  });
  return found;
}

function wallViolations(walls: Set<string>, current: Frame): Violation[] {
  return current.robots.flatMap((robot, index) =>
    walls.has(key(robot.position))
      ? [{ kind: "wall" as const, tick: current.tick, robots: [index], cell: robot.position }]
      : [],
  );
}

export function auditTrace(trace: Trace): AuditReport {
  const walls = new Set(trace.walls.map(key));
  const violations: Violation[] = [];
  let blockedTicks = 0;
  let replansWhileBlocked = 0;
  trace.frames.forEach((current, index) => {
    if (current.blocked.length > 0) {
      blockedTicks += 1;
      replansWhileBlocked +=
        current.replanned - (trace.frames[index - 1]?.replanned ?? current.replanned);
    }
    violations.push(...wallViolations(walls, current), ...vertexViolations(current));
    const previous = trace.frames[index - 1];
    if (previous)
      violations.push(
        ...swapViolations(previous, current),
        ...movementViolations(previous, current),
      );
  });
  return {
    clean: violations.length === 0,
    ticksChecked: trace.frames.length,
    blockedTicks,
    replansWhileBlocked,
    violations,
  };
}
