import { describe, expect, it } from "vitest";
import type { Cell, Frame, RobotState, Trace } from "./data";
import { auditTrace } from "./traceAudit";

function robot(position: Cell): RobotState {
  return { position, mode: "to_pickup", broken: false, slowed: false, goal: null };
}

function frame(tick: number, cells: Cell[], blocked: Cell[] = [], replanned = 0): Frame {
  return {
    tick,
    robots: cells.map(robot),
    blocked,
    completed: 0,
    deadlocks: 0,
    replanned,
    collisions: 0,
    expansions: 0,
  };
}

function trace(frames: Frame[], walls: Cell[] = []): Trace {
  return { planner: "prioritized", seed: 1, width: 5, height: 5, walls, failures: [], frames };
}

describe("auditTrace", () => {
  it("passes a trace that detours around a blocked aisle", () => {
    const report = auditTrace(
      trace([
        frame(
          0,
          [
            [0, 0],
            [4, 4],
          ],
          [[1, 0]],
        ),
        frame(
          1,
          [
            [0, 1],
            [4, 3],
          ],
          [[1, 0]],
          1,
        ),
        frame(
          2,
          [
            [1, 1],
            [3, 3],
          ],
          [[1, 0]],
          1,
        ),
      ]),
    );
    expect(report.clean).toBe(true);
    expect(report.ticksChecked).toBe(3);
    expect(report.blockedTicks).toBe(3);
    expect(report.replansWhileBlocked).toBe(1);
    expect(report.violations).toEqual([]);
  });

  it("reports two robots on one cell", () => {
    const report = auditTrace(
      trace([
        frame(0, [
          [0, 1],
          [1, 2],
        ]),
        frame(1, [
          [1, 1],
          [1, 1],
        ]),
      ]),
    );
    expect(report.clean).toBe(false);
    expect(report.violations).toEqual([{ kind: "vertex", tick: 1, robots: [0, 1], cell: [1, 1] }]);
  });

  it("reports robots swapping cells", () => {
    const report = auditTrace(
      trace([
        frame(0, [
          [0, 0],
          [1, 0],
        ]),
        frame(1, [
          [1, 0],
          [0, 0],
        ]),
      ]),
    );
    expect(report.violations).toEqual([{ kind: "swap", tick: 1, robots: [0, 1], cell: [1, 0] }]);
  });

  it("reports a robot entering a blocked aisle", () => {
    const report = auditTrace(trace([frame(0, [[0, 0]], [[1, 0]]), frame(1, [[1, 0]], [[1, 0]])]));
    expect(report.violations).toEqual([{ kind: "blocked", tick: 1, robots: [0], cell: [1, 0] }]);
  });

  it("allows a robot already in a cell when it becomes blocked", () => {
    const report = auditTrace(trace([frame(0, [[1, 0]]), frame(1, [[1, 0]], [[1, 0]])]));
    expect(report.clean).toBe(true);
  });

  it("reports a robot on a wall", () => {
    const report = auditTrace(trace([frame(0, [[2, 2]])], [[2, 2]]));
    expect(report.violations).toEqual([{ kind: "wall", tick: 0, robots: [0], cell: [2, 2] }]);
  });

  it("reports teleports longer than one step", () => {
    const report = auditTrace(trace([frame(0, [[0, 0]]), frame(1, [[2, 0]])]));
    expect(report.violations).toEqual([{ kind: "jump", tick: 1, robots: [0], cell: [2, 0] }]);
  });
});
