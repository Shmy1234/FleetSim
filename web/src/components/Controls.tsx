import type { Dispatch } from "react";
import { SPEEDS, type PlaybackAction, type PlaybackState } from "../playback";

export function Controls({
  state,
  dispatch,
}: {
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
}) {
  return (
    <div className="toolbar" role="group" aria-label="Playback">
      <button type="button" className="button primary" onClick={() => dispatch({ type: "toggle" })}>
        {state.playing ? "Pause" : "Play"}
      </button>
      <button
        type="button"
        className="button"
        aria-label="Step back"
        onClick={() => dispatch({ type: "step", delta: -1 })}
      >
        ◀
      </button>
      <button
        type="button"
        className="button"
        aria-label="Step forward"
        onClick={() => dispatch({ type: "step", delta: 1 })}
      >
        ▶
      </button>
      <input
        className="scrubber"
        type="range"
        min={0}
        max={state.lastTick}
        value={state.tick}
        aria-label="Simulation tick"
        onChange={(event) => dispatch({ type: "seek", tick: Number(event.target.value) })}
      />
      <span className="tick" aria-live="off">
        tick {state.tick} / {state.lastTick}
      </span>
      {SPEEDS.map((speed) => (
        <button
          key={speed}
          type="button"
          className="button"
          aria-pressed={state.speed === speed}
          onClick={() => dispatch({ type: "speed", speed })}
        >
          {speed}×
        </button>
      ))}
    </div>
  );
}
