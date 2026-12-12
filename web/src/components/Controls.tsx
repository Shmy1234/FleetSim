import type { Dispatch } from "react";
import type { FailureEvent } from "../data";
import { SPEEDS, type PlaybackAction, type PlaybackState } from "../playback";
import { failureStatus } from "./MetricsPanel";

const KIND_LABELS: Record<FailureEvent["kind"], string> = {
  breakdown: "breakdown",
  blocked_aisle: "blocked aisle",
  slowed: "slowed robot",
};

const LANE_HEIGHT = 24;
const LANE_GAP = 2;
const MIN_SLOT_PERCENT = 9.5;

function layoutFailureMarkers(failures: readonly FailureEvent[], lastTick: number) {
  const indexed = failures.map((failure, index) => {
    const start = Math.min(Math.max(failure.start, 0), lastTick);
    const end = Math.min(start + Math.max(failure.duration, 1), lastTick);
    const left = (start / lastTick) * 100;
    const width = ((end - start) / lastTick) * 100;
    const slotLeft = Math.min(left, 100 - MIN_SLOT_PERCENT);
    const slotRight = Math.min(100, Math.max(slotLeft + width, slotLeft + MIN_SLOT_PERCENT));
    return { failure, index, left, width, slotLeft, slotRight };
  });
  const ordered = [...indexed].sort((a, b) => a.slotLeft - b.slotLeft || a.index - b.index);
  const laneEnds: number[] = [];
  const laneByIndex = new Map<number, number>();
  for (const item of ordered) {
    let lane = laneEnds.findIndex((laneEnd) => item.slotLeft >= laneEnd + 0.5);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.slotRight);
    } else {
      laneEnds[lane] = item.slotRight;
    }
    laneByIndex.set(item.index, lane);
  }
  return {
    lanes: Math.max(laneEnds.length, 1),
    items: indexed.map((item) => ({ ...item, lane: laneByIndex.get(item.index) ?? 0 })),
  };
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
  onSeek: (target: number, index: number) => void;
}) {
  if (failures.length === 0 || lastTick <= 0) return null;
  const { lanes, items } = layoutFailureMarkers(failures, lastTick);
  const trackHeight = lanes * LANE_HEIGHT + Math.max(lanes - 1, 0) * LANE_GAP + 6;
  return (
    <div
      className="failure-markers"
      role="group"
      aria-label="Failure timeline markers"
      style={{ height: `${trackHeight}px` }}
    >
      {items.map(({ failure, index, left, width, lane }) => {
        const status = failureStatus(failure, tick);
        const label = `Jump to ${KIND_LABELS[failure.kind]} failure at tick ${failure.start} (${status})`;
        const top = lane * (LANE_HEIGHT + LANE_GAP) + 2;
        return (
          <button
            key={index}
            type="button"
            className={`failure-marker ${failure.kind} ${status}`}
            style={{
              left: `min(${left}%, calc(100% - 24px))`,
              width: `max(${width}%, 24px)`,
              top: `${top}px`,
            }}
            aria-label={label}
            title={label}
            onClick={() => onSeek(failure.start, index)}
          />
        );
      })}
    </div>
  );
}

function TransportButtons({
  state,
  dispatch,
}: {
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
}) {
  return (
    <div className="transport-buttons">
      <button
        type="button"
        className="button primary"
        aria-keyshortcuts="Space"
        disabled={state.lastTick === 0}
        onClick={() => dispatch({ type: "toggle" })}
      >
        <span className={state.playing ? "play-icon pause" : "play-icon"} aria-hidden="true" />
        {state.playing ? "Pause" : state.tick === state.lastTick ? "Replay" : "Play"}
      </button>
      <button
        type="button"
        className="button icon-button"
        aria-label="Step back"
        title="Step back"
        aria-keyshortcuts="ArrowLeft"
        disabled={state.tick === 0}
        onClick={() => dispatch({ type: "step", delta: -1 })}
      >
        <span className="step-icon back" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="button icon-button"
        aria-label="Step forward"
        title="Step forward"
        aria-keyshortcuts="ArrowRight"
        disabled={state.tick === state.lastTick}
        onClick={() => dispatch({ type: "step", delta: 1 })}
      >
        <span className="step-icon" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="button icon-button reset-button"
        aria-label="Reset playback"
        title="Reset playback"
        aria-keyshortcuts="Home"
        onClick={() => dispatch({ type: "jumpStart" })}
      >
        <span aria-hidden="true">↺</span>
      </button>
    </div>
  );
}

export function Controls({
  state,
  dispatch,
  failures,
  onFailureSeek,
}: {
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
  failures: readonly FailureEvent[];
  onFailureSeek: (tick: number, index: number) => void;
}) {
  return (
    <div className="controls-stack" role="group" aria-label="Playback">
      <div className="toolbar playback">
        <TransportButtons state={state} dispatch={dispatch} />
        <span className="tick">
          Tick <strong>{state.tick}</strong> / {state.lastTick}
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
      <div className="scrubber-wrap">
        <label className="visually-hidden" htmlFor="simulation-tick">
          Simulation tick
        </label>
        <input
          id="simulation-tick"
          className="scrubber"
          type="range"
          min={0}
          max={state.lastTick}
          value={state.tick}
          aria-valuetext={`Tick ${state.tick} of ${state.lastTick}`}
          disabled={state.lastTick === 0}
          onChange={(event) => dispatch({ type: "seek", tick: Number(event.target.value) })}
        />
        <FailureMarkers
          failures={failures}
          tick={state.tick}
          lastTick={state.lastTick}
          onSeek={onFailureSeek}
        />
      </div>
      <p className="caption shortcut-hints">
        <kbd>Space</kbd> play/pause <span>·</span> <kbd>←</kbd>/<kbd>→</kbd> step <span>·</span>{" "}
        <kbd>Home</kbd>/<kbd>End</kbd> jump
      </p>
    </div>
  );
}
