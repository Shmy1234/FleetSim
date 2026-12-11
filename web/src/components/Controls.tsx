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
    <div className="toolbar playback" role="group" aria-label="Playback">
      <button
        type="button"
        className="button primary"
        disabled={state.lastTick === 0}
        onClick={() => dispatch({ type: "toggle" })}
      >
        {state.playing ? "Pause" : state.tick === state.lastTick ? "Replay" : "Play"}
      </button>
      <button
        type="button"
        className="button"
        aria-label="Step back"
        disabled={state.tick === 0}
        onClick={() => dispatch({ type: "step", delta: -1 })}
      >
        ◀
      </button>
      <button
        type="button"
        className="button"
        aria-label="Step forward"
        disabled={state.tick === state.lastTick}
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
        aria-valuetext={`Tick ${state.tick} of ${state.lastTick}`}
        disabled={state.lastTick === 0}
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
          aria-label={`${speed} times playback speed`}
          onClick={() => dispatch({ type: "speed", speed })}
        >
          {speed}×
        </button>
      ))}
    </div>
  );
}
