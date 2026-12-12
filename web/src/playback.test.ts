import { describe, expect, it } from "vitest";
import { initialPlayback, playbackReducer } from "./playback";

const loaded = playbackReducer(initialPlayback, { type: "load", lastTick: 3 });

describe("playbackReducer", () => {
  it("loads at tick zero, paused", () => {
    expect(loaded).toMatchObject({ tick: 0, lastTick: 3, playing: false });
  });

  it("loads with a clamped initial tick and valid speed", () => {
    const restored = playbackReducer(initialPlayback, {
      type: "load",
      lastTick: 3,
      initialTick: 10,
      initialSpeed: 16,
    });
    expect(restored).toEqual({ tick: 3, lastTick: 3, playing: false, speed: 16 });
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

  it("jumps cleanly to start and end while pausing playback", () => {
    const playing = playbackReducer(loaded, { type: "toggle" });
    const atEnd = playbackReducer(playing, { type: "jumpEnd" });
    expect(atEnd).toMatchObject({ tick: 3, playing: false });
    const atStart = playbackReducer(atEnd, { type: "jumpStart" });
    expect(atStart).toMatchObject({ tick: 0, playing: false });
  });

  it("stays paused when toggling a single-frame trace", () => {
    const single = playbackReducer(initialPlayback, { type: "load", lastTick: 0 });
    expect(playbackReducer(single, { type: "toggle" })).toMatchObject({
      tick: 0,
      lastTick: 0,
      playing: false,
    });
  });

  it("pauses active playback without altering the current tick", () => {
    const playing = playbackReducer(playbackReducer(loaded, { type: "seek", tick: 2 }), {
      type: "toggle",
    });
    expect(playbackReducer(playing, { type: "pause" })).toMatchObject({
      tick: 2,
      playing: false,
    });
  });

  it("stops a recorded excerpt on its final frame after a pause and resume", () => {
    const excerpt = playbackReducer(loaded, { type: "playExcerpt", start: 0, end: 2 });
    const advanced = playbackReducer(excerpt, { type: "advance" });
    const paused = playbackReducer(advanced, { type: "pause" });
    const resumed = playbackReducer(paused, { type: "toggle" });
    const stopped = playbackReducer(resumed, { type: "advance" });
    expect(stopped).toMatchObject({ tick: 2, playing: false });
  });
});
