import { describe, expect, it } from "vitest";
import { buildUrlSearch, parseUrlState } from "./urlState";

describe("parseUrlState", () => {
  it("parses valid run, tick, and speed from legacy links parameters", () => {
    expect(parseUrlState("?run=local-1&tick=42&speed=16&theme=light")).toEqual({
      run: "local-1",
      tick: 42,
      speed: 16,
    });
  });

  it("ignores invalid, negative, or out-of-set parameters", () => {
    expect(parseUrlState("?run=%20%20&tick=-5&speed=9&theme=sepia")).toEqual({
      run: null,
      tick: null,
      speed: null,
    });
    expect(parseUrlState("?tick=12.5&speed=abc")).toEqual({
      run: null,
      tick: null,
      speed: null,
    });
  });

  it("handles empty search strings cleanly", () => {
    expect(parseUrlState("")).toEqual({
      run: null,
      tick: null,
      speed: null,
    });
  });
});

describe("buildUrlSearch", () => {
  it("serializes non-default state and omits default tick and speed", () => {
    expect(
      buildUrlSearch({
        run: "global-1",
        tick: 15,
        speed: 1,
      }),
    ).toBe("?run=global-1&tick=15&speed=1");

    expect(
      buildUrlSearch({
        run: "local-1",
        tick: 0,
        speed: 4,
      }),
    ).toBe("?run=local-1");
  });

  it("preserves unrelated query parameters and clears removed values", () => {
    const next = buildUrlSearch({ tick: 0 }, "?view=embed&run=local-1&tick=20&theme=light");
    expect(next).toBe("?view=embed&run=local-1");
  });

  it("drops a legacy theme parameter because the dashboard has one fixed palette", () => {
    expect(buildUrlSearch({ run: "local-1" }, "?theme=dark")).toBe("?run=local-1");
  });
});
