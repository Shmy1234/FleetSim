import type { RobotMode } from "./data";

export interface Palette {
  readonly floor: string;
  readonly gridLine: string;
  readonly shelf: string;
  readonly shelfEdge: string;
  readonly blocked: string;
  readonly blockedFill: string;
  readonly broken: string;
  readonly slowed: string;
  readonly axis: string;
  readonly accent: string;
  readonly info: string;
  readonly muted: string;
  readonly idle: string;
  readonly selection: string;
  readonly robotInk: string;
}

export const palette: Palette = {
  floor: "#f6f7f1",
  gridLine: "#d3d9cd",
  shelf: "#c5cfbe",
  shelfEdge: "#a1ae9a",
  blocked: "#9c461b",
  blockedFill: "rgba(156, 70, 27, 0.16)",
  broken: "#962e37",
  slowed: "#855514",
  axis: "#647265",
  accent: "#365a41",
  info: "#365c76",
  muted: "#605472",
  idle: "#555f55",
  selection: "#9c461b",
  robotInk: "#ffffff",
};

export function getModeColors(): Record<RobotMode, string> {
  return {
    to_pickup: palette.accent,
    to_dropoff: palette.info,
    returning: palette.muted,
    idle: palette.idle,
  };
}

export const modeLabels: Record<RobotMode, string> = {
  to_pickup: "To pickup",
  to_dropoff: "To dropoff",
  returning: "Returning home",
  idle: "Idle",
};
