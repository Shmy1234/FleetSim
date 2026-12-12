import { describe, expect, it } from "vitest";
import { buildScene, clampCamera, DEFAULT_CAMERA, pickRobot, project } from "./projection";
import type { Frame, Trace } from "./data";

const frame: Frame = {
  tick: 3,
  robots: [
    { position: [0, 0], mode: "idle", broken: false, slowed: false, goal: null },
    { position: [3, 2], mode: "to_pickup", broken: true, slowed: false, goal: [1, 1] },
  ],
  blocked: [[2, 2]],
  completed: 0,
  deadlocks: 0,
  replanned: 0,
  collisions: 0,
  expansions: 0,
};

const trace: Trace = {
  planner: "global",
  seed: 1,
  width: 4,
  height: 3,
  walls: [[1, 0]],
  failures: [],
  frames: [frame],
};

describe("project", () => {
  it("maps the grid centre to the origin and raises points with height", () => {
    const camera = { ...DEFAULT_CAMERA, scale: 10 };
    const centre = project([2, 1.5, 0], trace, camera);
    expect(centre.x).toBeCloseTo(0);
    expect(centre.y).toBeCloseTo(0);
    expect(project([2, 1.5, 1], trace, camera).y).toBeLessThan(centre.y);
  });

  it("rotating by 180 degrees mirrors a point through the centre", () => {
    const a = project([0, 0, 0], trace, DEFAULT_CAMERA);
    const b = project([0, 0, 0], trace, { ...DEFAULT_CAMERA, yaw: DEFAULT_CAMERA.yaw + 180 });
    expect(b.x).toBeCloseTo(-a.x);
    expect(b.y).toBeCloseTo(-a.y);
  });

  it("puts nearer points at larger depth", () => {
    const far = project([0, 0, 0], trace, { ...DEFAULT_CAMERA, yaw: 45 });
    const near = project([4, 3, 0], trace, { ...DEFAULT_CAMERA, yaw: 45 });
    expect(near.depth).toBeGreaterThan(far.depth);
  });
});

describe("clampCamera", () => {
  it("keeps pitch and scale in range and wraps yaw", () => {
    const camera = clampCamera({ yaw: 400, pitch: 120, scale: 0.01 });
    expect(camera.yaw).toBe(40);
    expect(camera.pitch).toBe(85);
    expect(camera.scale).toBeGreaterThan(0.01);
  });
});

describe("buildScene", () => {
  it("emits shelves, blocked barriers and robots sorted far to near", () => {
    const scene = buildScene(trace, frame, DEFAULT_CAMERA);
    expect(scene.map((item) => item.kind).sort()).toEqual(["blocked", "robot", "robot", "shelf"]);
    const depths = scene.map((item) => item.depth);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
    const broken = scene.find((item) => item.kind === "robot" && item.robot === 1);
    expect(broken?.kind === "robot" && broken.broken).toBe(true);
  });
});

describe("pickRobot", () => {
  it("returns the robot under a screen point and null elsewhere", () => {
    const camera = { ...DEFAULT_CAMERA, scale: 40 };
    const top = project([3.5, 2.5, 0.5], trace, camera);
    expect(pickRobot(trace, frame, camera, top.x, top.y)).toBe(1);
    expect(pickRobot(trace, frame, camera, 5000, 5000)).toBeNull();
  });
});
