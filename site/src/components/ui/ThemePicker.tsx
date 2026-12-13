"use client";

import { applyTheme, useThemeChoice, type ThemeChoice } from "./ThemeToggle";

export function ThemePicker() {
  const choice = useThemeChoice();
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">Theme</legend>
      {(["system", "light", "dark"] as ThemeChoice[]).map((value) => (
        <label key={value} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm ${choice === value ? "border-accent bg-accent-soft font-semibold" : "border-divider-strong bg-surface hover:bg-surface-2"}`}>
          <input type="radio" name="theme" value={value} checked={choice === value} onChange={() => applyTheme(value)} className="accent-[var(--accent)]" />
          {value === "system" ? "Match system" : value === "light" ? "Light" : "Dark"}
        </label>
      ))}
    </fieldset>
  );
}
