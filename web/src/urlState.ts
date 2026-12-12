import type { Theme } from "./palette";
import { SPEEDS, initialPlayback } from "./playback";

export interface UrlState {
  readonly run: string | null;
  readonly tick: number | null;
  readonly speed: number | null;
  readonly theme: Theme | null;
}

function parseNonNegativeInt(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const value = Number.parseInt(raw.trim(), 10);
  return Number.isSafeInteger(value) ? value : null;
}

function parseSpeed(raw: string | null): number | null {
  const parsed = parseNonNegativeInt(raw);
  if (parsed === null) {
    return null;
  }
  return (SPEEDS as readonly number[]).includes(parsed) ? parsed : null;
}

function parseTheme(raw: string | null): Theme | null {
  if (raw === "dark" || raw === "light") {
    return raw;
  }
  return null;
}

export function parseUrlState(search: string): UrlState {
  const params = new URLSearchParams(search);
  const rawRun = params.get("run")?.trim() ?? "";
  return {
    run: rawRun.length > 0 ? rawRun : null,
    tick: parseNonNegativeInt(params.get("tick")),
    speed: parseSpeed(params.get("speed")),
    theme: parseTheme(params.get("theme")),
  };
}

export function buildUrlSearch(
  state: Partial<UrlState>,
  currentSearch = "",
  keepDark = false,
): string {
  const params = new URLSearchParams(currentSearch);
  if (state.run !== undefined) {
    if (state.run !== null && state.run.trim().length > 0) {
      params.set("run", state.run.trim());
    } else {
      params.delete("run");
    }
  }
  if (state.tick !== undefined) {
    if (state.tick !== null && Number.isInteger(state.tick) && state.tick > 0) {
      params.set("tick", String(state.tick));
    } else {
      params.delete("tick");
    }
  }
  if (state.speed !== undefined) {
    if (
      state.speed !== null &&
      (SPEEDS as readonly number[]).includes(state.speed) &&
      state.speed !== initialPlayback.speed
    ) {
      params.set("speed", String(state.speed));
    } else {
      params.delete("speed");
    }
  }
  if (state.theme !== undefined) {
    if (state.theme === "light" || (keepDark && state.theme === "dark")) {
      params.set("theme", state.theme);
    } else {
      params.delete("theme");
    }
  }
  const encoded = params.toString();
  return encoded.length > 0 ? `?${encoded}` : "";
}
