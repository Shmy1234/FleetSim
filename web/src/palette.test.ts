import { describe, expect, it } from "vitest";
import { darkPalette, getModeColors, getPalette, lightPalette } from "./palette";

function linearChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

function contrastRatio(first: string, second: string): number {
  const a = luminance(first);
  const b = luminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("theme palettes", () => {
  it("returns distinct dark and light palettes and mode colors", () => {
    expect(getPalette("dark")).toEqual(darkPalette);
    expect(getPalette("light")).toEqual(lightPalette);
    expect(getModeColors("dark").to_pickup).toBe(darkPalette.accent);
    expect(getModeColors("light").to_pickup).toBe(lightPalette.accent);
    expect(darkPalette.floor).not.toBe(lightPalette.floor);
  });

  it("maintains WCAG AA contrast ratios for robot labels on discs", () => {
    for (const theme of ["dark", "light"] as const) {
      const active = getPalette(theme);
      const modes = getModeColors(theme);
      expect(contrastRatio(active.robotInk, modes.to_pickup)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.robotInk, modes.to_dropoff)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.robotInk, active.broken)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("maintains clear non-text UI contrast between canvas indicators and floor", () => {
    for (const theme of ["dark", "light"] as const) {
      const active = getPalette(theme);
      expect(contrastRatio(active.accent, active.floor)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.info, active.floor)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.broken, active.floor)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.slowed, active.floor)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.muted, active.floor)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
