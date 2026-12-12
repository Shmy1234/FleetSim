import { describe, expect, it } from "vitest";
import { playbackActionFromKey } from "./keyboard";

describe("playbackActionFromKey", () => {
  it("maps playback shortcut keys to reducer actions", () => {
    expect(playbackActionFromKey({ key: " ", code: "Space", target: document.body })).toEqual({
      type: "toggle",
    });
    expect(playbackActionFromKey({ key: "ArrowLeft", target: document.body })).toEqual({
      type: "step",
      delta: -1,
    });
    expect(playbackActionFromKey({ key: "ArrowRight", target: document.body })).toEqual({
      type: "step",
      delta: 1,
    });
    expect(playbackActionFromKey({ key: "Home", target: document.body })).toEqual({
      type: "jumpStart",
    });
    expect(playbackActionFromKey({ key: "End", target: document.body })).toEqual({
      type: "jumpEnd",
    });
  });

  it("ignores keys with modifier keys pressed", () => {
    expect(playbackActionFromKey({ key: "ArrowLeft", ctrlKey: true, target: document.body })).toBe(
      null,
    );
    expect(playbackActionFromKey({ key: "ArrowRight", altKey: true, target: document.body })).toBe(
      null,
    );
    expect(playbackActionFromKey({ key: " ", metaKey: true, target: document.body })).toBe(null);
  });

  it("ignores keys when focus is inside form inputs or selects", () => {
    const input = document.createElement("input");
    const select = document.createElement("select");
    const textarea = document.createElement("textarea");
    expect(playbackActionFromKey({ key: "ArrowRight", target: input })).toBe(null);
    expect(playbackActionFromKey({ key: " ", target: select })).toBe(null);
    expect(playbackActionFromKey({ key: "Home", target: textarea })).toBe(null);
  });

  it("defers Space to the focused robot table disclosure", () => {
    const summary = document.createElement("summary");
    expect(playbackActionFromKey({ key: " ", code: "Space", target: summary })).toBe(null);
  });

  it("defers Space to focused buttons while allowing navigation arrows", () => {
    const button = document.createElement("button");
    expect(playbackActionFromKey({ key: " ", code: "Space", target: button })).toBe(null);
    expect(playbackActionFromKey({ key: "ArrowRight", target: button })).toEqual({
      type: "step",
      delta: 1,
    });
  });
});
