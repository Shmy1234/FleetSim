import type { Dispatch } from "react";
import type { FailureEvent } from "../data";
import { SPEEDS, type PlaybackAction, type PlaybackState } from "../playback";

const KIND_LABELS: Record<FailureEvent["kind"], string> = {
  breakdown: "breakdown",
  blocked_aisle: "blocked aisle",
  slowed: "slowed robot",
};

function markerStatus(failure: FailureEvent, tick: number): "active" | "scheduled" | "ended" {
  if (tick >= failure.start && tick < failure.start + failure.duration) {
    return "active";
  }
  return tick < failure.start ? "scheduled" : "ended";
}

function FailureMarkers({
  failures,
  tick,
  lastTick,
  onSeek,
}: {
  failures: readonly FailureEvent[];
  tick: number;
  lastTick: number;
  onSeek: (target: number) => void;
}) {
  if (failures.length === 0 || lastTick <= 0) {
    return null;
  }
  return (
    <div className="failure-markers" role="group" aria-label="Failure timeline markers">
      {failures.map((failure, index) => {
        const start = Math.min(Math.max(failure.start, 0), lastTick);
        const end = Math.min(start + Math.max(failure.duration, 1), lastTick);
        const left = (start / lastTick) * 100;
        const width = Math.max(((end - start) / lastTick) * 100, 1.5);
        const status = markerStatus(failure, tick);
        const label = `Jump to ${KIND_LABELS[failure.kind]} failure at tick ${failure.start} (${status})`;
        return (
          <button
            key={index}
            type="button"
            className={`failure-marker ${failure.kind} ${status}`}
            style={{
              left: `${left.toFixed(2)}%`,
              width: `${Math.min(width, 100 - left).toFixed(2)}%`,
            }}
            aria-label={label}
            title={label}
            onClick={() => onSeek(failure.start)}
          />
        );
      })}
    </div>
  );
}

export function Controls({
  state,
  dispatch,
  failures = [],
}: {
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
  failures?: readonly FailureEvent[];
}) {
  return (
    <div className="controls-stack">
      <div className="toolbar playback" role="group" aria-label="Playback">
        <button
          type="button"
          className="button primary"
          aria-keyshortcuts="Space"
          disabled={state.lastTick === 0}
          onClick={() => dispatch({ type: "toggle" })}
        >
          {state.playing ? "Pause" : state.tick === state.lastTick ? "Replay" : "Play"}
        </button>
        <button
          type="button"
          className="button"
          aria-label="Step back"
          aria-keyshortcuts="ArrowLeft"
          disabled={state.tick === 0}
          onClick={() => dispatch({ type: "step", delta: -1 })}
        >
          ◀
        </button>
        <button
          type="button"
          className="button"
          aria-label="Step forward"
          aria-keyshortcuts="ArrowRight"
          disabled={state.tick === state.lastTick}
          onClick={() => dispatch({ type: "step", delta: 1 })}
        >
          ▶
        </button>
        <div className="scrubber-wrap">
          <input
            className="scrubber"
            type="range"
            min={0}
            max={state.lastTick}
            value={state.tick}
            aria-label="Simulation tick"
            aria-valuetext={`Tick ${state.tick} of ${state.lastTick}`}
            disabled={state.lastTick === 0}
            onChange={(event) => dispatch({ type: "seek", tick: Number(event.target.value) })}
          />
          <FailureMarkers
            failures={failures}
            tick={state.tick}
            lastTick={state.lastTick}
            onSeek={(target) => dispatch({ type: "seek", tick: target })}
          />
        </div>
        <span className="tick" aria-live="off">
          tick {state.tick} / {state.lastTick}
        </span>
        <div className="speed-group" role="group" aria-label="Playback speed">
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              className="button"
              aria-pressed={state.speed === speed}
              aria-label={`${speed} times playback speed`}
              onClick={() => dispatch({ type: "speed", speed })}
            >
              {speed}×
            </button>
          ))}
        </div>
      </div>
      <p className="caption shortcut-hints">
        Shortcuts: <kbd>Space</kbd> play/pause · <kbd>←</kbd>/<kbd>→</kbd> step · <kbd>Home</kbd>/
        <kbd>End</kbd> jump
      </p>
    </div>
  );
}
