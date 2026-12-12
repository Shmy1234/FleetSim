import { describe, expect, it } from "vitest";
import { getModeColors, palette } from "./palette";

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

describe("warehouse palette", () => {
  it("gives every robot mode a distinct color", () => {
    const colors = Object.values(getModeColors());
    expect(new Set(colors).size).toBe(colors.length);
    expect(getModeColors().to_pickup).toBe(palette.accent);
  });

  it("maintains contrast for robot numbers and breakdown symbols", () => {
    for (const color of [...Object.values(getModeColors()), palette.broken]) {
      expect(contrastRatio(palette.robotInk, color)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("maintains contrast between canvas indicators and the floor", () => {
    for (const color of [
      palette.accent,
      palette.info,
      palette.broken,
      palette.slowed,
      palette.muted,
      palette.selection,
    ]) {
      expect(contrastRatio(color, palette.floor)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
