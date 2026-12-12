export interface PlaybackState {
  tick: number;
  lastTick: number;
  playing: boolean;
  speed: number;
  excerptEnd?: number | undefined;
}

export type PlaybackAction =
  | { type: "load"; lastTick: number; initialTick?: number; initialSpeed?: number }
  | { type: "toggle" }
  | { type: "playExcerpt"; start: number; end: number }
  | { type: "advance" }
  | { type: "pause" }
  | { type: "seek"; tick: number }
  | { type: "step"; delta: number }
  | { type: "jumpStart" }
  | { type: "jumpEnd" }
  | { type: "speed"; speed: number };

export const SPEEDS = [1, 4, 16] as const;

export const initialPlayback: PlaybackState = { tick: 0, lastTick: 0, playing: false, speed: 4 };

function clamp(tick: number, lastTick: number): number {
  return Math.min(Math.max(Math.round(tick), 0), lastTick);
}

function validSpeed(speed: number | undefined, fallback: number): number {
  if (speed !== undefined && (SPEEDS as readonly number[]).includes(speed)) {
    return speed;
  }
  return fallback;
}

export function playbackReducer(state: PlaybackState, action: PlaybackAction): PlaybackState {
  switch (action.type) {
    case "load": {
      const lastTick = Math.max(action.lastTick, 0);
      return {
        ...state,
        tick: clamp(action.initialTick ?? 0, lastTick),
        lastTick,
        playing: false,
        speed: validSpeed(action.initialSpeed, state.speed),
      };
    }
    case "toggle": {
      if (state.lastTick === 0) {
        return { ...state, playing: false };
      }
      const restart = !state.playing && state.tick >= state.lastTick;
      return { ...state, playing: !state.playing, tick: restart ? 0 : state.tick };
    }
    case "playExcerpt":
      return { ...state, tick: action.start, excerptEnd: action.end, speed: 1, playing: true };
    case "pause":
      return { ...state, playing: false };
    case "advance": {
      if (!state.playing) {
        return state;
      }
      const tick = clamp(state.tick + 1, state.lastTick);
      const playing = tick < (state.excerptEnd ?? state.lastTick);
      return { ...state, tick, playing, excerptEnd: playing ? state.excerptEnd : undefined };
    }
    case "seek":
      return {
        ...state,
        tick: clamp(action.tick, state.lastTick),
        playing: false,
        excerptEnd: undefined,
      };
    case "step":
      return playbackReducer(state, { type: "seek", tick: state.tick + action.delta });
    case "jumpStart":
      return playbackReducer(state, { type: "seek", tick: 0 });
    case "jumpEnd":
      return playbackReducer(state, { type: "seek", tick: state.lastTick });
    case "speed":
      return { ...state, speed: validSpeed(action.speed, state.speed) };
  }
}
