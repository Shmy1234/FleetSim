import type { RobotMode } from "./data";

export type Theme = "dark" | "light";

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

export const darkPalette: Palette = {
  floor: "#101924",
  gridLine: "#29394a",
  shelf: "#425266",
  shelfEdge: "#728297",
  blocked: "#f5a658",
  blockedFill: "rgba(245, 166, 88, 0.22)",
  broken: "#ff9b9c",
  slowed: "#f2c177",
  axis: "#78889b",
  accent: "#6bd7e7",
  info: "#91b7fc",
  muted: "#c6ced9",
  idle: "#8d9caf",
  selection: "#ffd69e",
  robotInk: "#111925",
};

export const lightPalette: Palette = {
  floor: "#f7f7f2",
  gridLine: "#d1d8db",
  shelf: "#a3afbb",
  shelfEdge: "#55677a",
  blocked: "#a95010",
  blockedFill: "rgba(169, 80, 16, 0.16)",
  broken: "#a52c39",
  slowed: "#855213",
  axis: "#6d7988",
  accent: "#126679",
  info: "#3059a2",
  muted: "#526073",
  idle: "#606c7d",
  selection: "#9f480b",
  robotInk: "#ffffff",
};

export function getPalette(theme: Theme): Palette {
  return theme === "light" ? lightPalette : darkPalette;
}

export function getModeColors(theme: Theme): Record<RobotMode, string> {
  const active = getPalette(theme);
  return {
    to_pickup: active.accent,
    to_dropoff: active.info,
    returning: active.muted,
    idle: active.idle,
  };
}

export const modeLabels: Record<RobotMode, string> = {
  to_pickup: "To pickup",
  to_dropoff: "To dropoff",
  returning: "Returning home",
  idle: "Idle",
};
