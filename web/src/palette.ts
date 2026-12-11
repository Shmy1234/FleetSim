import type { RobotMode } from "./data";

export type Theme = "dark" | "light";

export interface Palette {
  readonly floor: string;
  readonly gridLine: string;
  readonly shelf: string;
  readonly blocked: string;
  readonly blockedFill: string;
  readonly broken: string;
  readonly slowed: string;
  readonly axis: string;
  readonly accent: string;
  readonly info: string;
  readonly muted: string;
  readonly idle: string;
  readonly robotInk: string;
}

export const darkPalette: Palette = {
  floor: "#111513",
  gridLine: "#1f2723",
  shelf: "#3e4a44",
  blocked: "#f87171",
  blockedFill: "rgba(248, 113, 113, 0.2)",
  broken: "#f87171",
  slowed: "#fbbf24",
  axis: "#3e4a44",
  accent: "#4ade80",
  info: "#60a5fa",
  muted: "#a5b2aa",
  idle: "#717b75",
  robotInk: "#090c0b",
};

export const lightPalette: Palette = {
  floor: "#f8faf9",
  gridLine: "#dce4df",
  shelf: "#5e6d65",
  blocked: "#dc2626",
  blockedFill: "rgba(220, 38, 38, 0.14)",
  broken: "#dc2626",
  slowed: "#b45309",
  axis: "#8a9990",
  accent: "#15803d",
  info: "#1d4ed8",
  muted: "#526359",
  idle: "#64746b",
  robotInk: "#ffffff",
};

export const palette = darkPalette;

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

export const modeColors: Record<RobotMode, string> = getModeColors("dark");

export const modeLabels: Record<RobotMode, string> = {
  to_pickup: "To pickup",
  to_dropoff: "To dropoff",
  returning: "Returning home",
  idle: "Idle",
};
