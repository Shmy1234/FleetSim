import { describe, expect, it } from "vitest";
import type { Cell, Frame, Trace } from "./data";
import { recordedBlockage, recordedTrail } from "./recordedBlockage";

const AISLE: Cell = [0, 7];

function frame(tick: number, blocked: boolean, positions: Cell[]): Frame {
  return {
    tick,
    robots: positions.map((position) => ({
      position,
      mode: "to_pickup",
      broken: false,
      slowed: false,
      goal: null,
    })),
    blocked: blocked ? [AISLE] : [],
    completed: 0,
    deadlocks: 0,
    replanned: 0,
    collisions: 0,
    expansions: 0,
  };
}

function trace(frames: Frame[], start = 6): Trace {
  return {
    planner: "local",
    seed: 1,
    width: 10,
    height: 10,
    walls: [],
    failures: [{ kind: "blocked_aisle", start, duration: 4, robot: 0, cell: AISLE }],
    frames,
  };
}

const frames = Array.from({ length: 14 }, (_, tick) =>
  frame(tick, tick >= 6 && tick < 10, [
    [9, 9],
    [Math.min(tick, 5), 7],
  ]),
);

describe("recordedBlockage", () => {
  it("finds the recorded onset and clearing frames and the nearest moving robot", () => {
    expect(recordedBlockage(trace(frames))).toEqual({
      cell: AISLE,
      before: 1,
      blocked: 6,
      cleared: 10,
      robot: 1,
    });
  });

  it("returns null when the trace never records the aisle clearing", () => {
    const stuck = frames.map((entry) => frame(entry.tick, entry.tick >= 6, [[9, 9]]));
    expect(recordedBlockage(trace(stuck))).toBeNull();
  });

  it("returns null when the blockage is outside the scheduled window", () => {
    expect(recordedBlockage(trace(frames, 11))).toBeNull();
  });
});

describe("recordedTrail", () => {
  it("lists the selected robot's recorded cells up to the current tick", () => {
    expect(recordedTrail(trace(frames), 3, 1)).toEqual([
      [0, 7],
      [1, 7],
      [2, 7],
      [3, 7],
    ]);
  });
});
