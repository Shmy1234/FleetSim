"use client";

import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { SPEEDS, type usePlayback } from "./usePlayback";

const iconBase = "inline-flex size-11 items-center justify-center rounded-md border";
const iconButton = `${iconBase} border-divider-strong bg-surface hover:bg-surface-2`;
const playButton = `${iconBase} border-accent bg-accent text-on-accent shadow-[0_6px_18px_-8px_var(--accent)] hover:bg-accent-hover`;

export function Transport({ playback, lastTick, label = "Tick" }: { playback: ReturnType<typeof usePlayback>; lastTick: number; label?: string }) {
  const { tick, setTick, playing, toggle, speed, setSpeed } = playback;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={iconButton} onClick={() => setTick(tick - 1)} aria-label="Previous tick">
        <SkipBack size={16} aria-hidden="true" />
      </button>
      <button type="button" className={playButton} onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
      <button type="button" className={iconButton} onClick={() => setTick(tick + 1)} aria-label="Next tick">
        <SkipForward size={16} aria-hidden="true" />
      </button>
      <label className="flex min-w-48 flex-1 items-center gap-3 text-sm">
        <span className="sr-only">{label}</span>
        <input type="range" min={0} max={lastTick} value={tick} onChange={(event) => setTick(Number(event.target.value))} className="h-11 flex-1 accent-[var(--accent)]" />
        <span className="num w-24 text-right text-text-2">
          {tick} / {lastTick}
        </span>
      </label>
      <div role="group" aria-label="Playback speed" className="flex gap-1">
        {SPEEDS.map((value) => (
          <button key={value} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)} className={`num min-h-11 min-w-11 rounded-md border text-sm ${speed === value ? "border-accent bg-accent-soft font-semibold" : "border-divider-strong bg-surface hover:bg-surface-2"}`}>
            {value}x
          </button>
        ))}
      </div>
    </div>
  );
}
