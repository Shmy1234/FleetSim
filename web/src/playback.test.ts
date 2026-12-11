import { describe, expect, it } from "vitest";
import { initialPlayback, playbackReducer } from "./playback";

const loaded = playbackReducer(initialPlayback, { type: "load", lastTick: 3 });

describe("playbackReducer", () => {
  it("loads at tick zero, paused", () => {
    expect(loaded).toMatchObject({ tick: 0, lastTick: 3, playing: false });
  });

  it("advances only while playing and stops at the end", () => {
    expect(playbackReducer(loaded, { type: "advance" }).tick).toBe(0);
    let state = playbackReducer(loaded, { type: "toggle" });
    for (let index = 0; index < 5; index += 1) {
      state = playbackReducer(state, { type: "advance" });
    }
    expect(state).toMatchObject({ tick: 3, playing: false });
  });

  it("restarts from zero when played at the end", () => {
    const atEnd = playbackReducer(loaded, { type: "seek", tick: 3 });
    expect(playbackReducer(atEnd, { type: "toggle" })).toMatchObject({ tick: 0, playing: true });
  });

  it("clamps seeks and steps", () => {
    expect(playbackReducer(loaded, { type: "seek", tick: 99 }).tick).toBe(3);
    expect(playbackReducer(loaded, { type: "step", delta: -1 }).tick).toBe(0);
  });
});
