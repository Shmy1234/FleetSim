export interface PlaybackState {
  tick: number;
  lastTick: number;
  playing: boolean;
  speed: number;
}

export type PlaybackAction =
  | { type: "load"; lastTick: number }
  | { type: "toggle" }
  | { type: "advance" }
  | { type: "seek"; tick: number }
  | { type: "step"; delta: number }
  | { type: "speed"; speed: number };

export const SPEEDS = [1, 4, 16] as const;

export const initialPlayback: PlaybackState = { tick: 0, lastTick: 0, playing: false, speed: 4 };

function clamp(tick: number, lastTick: number): number {
  return Math.min(Math.max(Math.round(tick), 0), lastTick);
}

export function playbackReducer(state: PlaybackState, action: PlaybackAction): PlaybackState {
  switch (action.type) {
    case "load":
      return { ...state, tick: 0, lastTick: Math.max(action.lastTick, 0), playing: false };
    case "toggle": {
      const restart = !state.playing && state.tick >= state.lastTick;
      return { ...state, playing: !state.playing, tick: restart ? 0 : state.tick };
    }
    case "advance": {
      if (!state.playing) {
        return state;
      }
      const tick = clamp(state.tick + 1, state.lastTick);
      return { ...state, tick, playing: tick < state.lastTick };
    }
    case "seek":
      return { ...state, tick: clamp(action.tick, state.lastTick), playing: false };
    case "step":
      return { ...state, tick: clamp(state.tick + action.delta, state.lastTick), playing: false };
    case "speed":
      return { ...state, speed: action.speed };
  }
}
