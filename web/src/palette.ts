import type { RobotMode } from "./data";

export const palette = {
  floor: "#111113",
  gridLine: "#1f1f23",
  shelf: "#3f3f46",
  blocked: "#f87171",
  broken: "#f87171",
  slowed: "#fbbf24",
  axis: "#3f3f46",
  accent: "#4ade80",
  info: "#60a5fa",
  muted: "#a1a1aa",
} as const;

export const modeColors: Record<RobotMode, string> = {
  to_pickup: palette.accent,
  to_dropoff: palette.info,
  returning: palette.muted,
  idle: "#71717a",
};

export const modeLabels: Record<RobotMode, string> = {
  to_pickup: "To pickup",
  to_dropoff: "To dropoff",
  returning: "Returning home",
  idle: "Idle",
};
