import type { Cell, Frame, RobotMode, Trace } from "./data";

export interface Camera {
  yaw: number;
  pitch: number;
  scale: number;
}

export interface Projected {
  x: number;
  y: number;
  depth: number;
}

export type Point3 = readonly [number, number, number];

export const DEFAULT_CAMERA: Camera = { yaw: 35, pitch: 50, scale: 24 };

export const HEIGHTS = { shelf: 1.1, blocked: 0.45, robot: 0.5 } as const;

export interface StaticItem {
  kind: "shelf" | "blocked";
  cell: Cell;
  depth: number;
}

export interface RobotItem {
  kind: "robot";
  cell: Cell;
  depth: number;
  robot: number;
  mode: RobotMode;
  broken: boolean;
  slowed: boolean;
}

export type SceneItem = StaticItem | RobotItem;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

export function clampCamera(camera: Camera): Camera {
  return {
    yaw: ((camera.yaw % 360) + 360) % 360,
    pitch: Math.min(85, Math.max(20, camera.pitch)),
    scale: Math.min(96, Math.max(6, camera.scale)),
  };
}

export function project(point: Point3, trace: Trace, camera: Camera): Projected {
  const dx = point[0] - trace.width / 2;
  const dy = point[1] - trace.height / 2;
  const yaw = radians(camera.yaw);
  const pitch = radians(camera.pitch);
  const across = dx * Math.cos(yaw) - dy * Math.sin(yaw);
  const along = dx * Math.sin(yaw) + dy * Math.cos(yaw);
  return {
    x: across * camera.scale,
    y: (along * Math.sin(pitch) - point[2] * Math.cos(pitch)) * camera.scale,
    depth: along * Math.cos(pitch) + point[2] * Math.sin(pitch),
  };
}

const cellDepth = (cell: Cell, trace: Trace, camera: Camera, height: number): number =>
  project([cell[0] + 0.5, cell[1] + 0.5, height / 2], trace, camera).depth;

export function buildScene(trace: Trace, frame: Frame, camera: Camera): SceneItem[] {
  const items: SceneItem[] = [
    ...trace.walls.map((cell) => ({
      kind: "shelf" as const,
      cell,
      depth: cellDepth(cell, trace, camera, HEIGHTS.shelf),
    })),
    ...frame.blocked.map((cell) => ({
      kind: "blocked" as const,
      cell,
      depth: cellDepth(cell, trace, camera, HEIGHTS.blocked),
    })),
    ...frame.robots.map((robot, index) => ({
      kind: "robot" as const,
      cell: robot.position,
      robot: index,
      mode: robot.mode,
      broken: robot.broken,
      slowed: robot.slowed,
      depth: cellDepth(robot.position, trace, camera, HEIGHTS.robot),
    })),
  ];
  return items.sort((a, b) => a.depth - b.depth);
}

export function pickRobot(
  trace: Trace,
  frame: Frame,
  camera: Camera,
  x: number,
  y: number,
): number | null {
  let best: { robot: number; distance: number } | null = null;
  frame.robots.forEach((robot, index) => {
    const top = project(
      [robot.position[0] + 0.5, robot.position[1] + 0.5, HEIGHTS.robot],
      trace,
      camera,
    );
    const distance = Math.hypot(top.x - x, top.y - y);
    if (distance <= camera.scale * 0.6 && (!best || distance < best.distance)) {
      best = { robot: index, distance };
    }
  });
  return best === null ? null : (best as { robot: number }).robot;
}
