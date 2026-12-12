import { describe, expect, it } from "vitest";
import { cliArguments, parseRunRequest, runSimulation } from "./simApi.mjs";

describe("parseRunRequest", () => {
  it("accepts a planner, seed and up to four blocked aisles", () => {
    const request = parseRunRequest({
      planner: "local",
      seed: 3,
      blocks: [{ x: 0, y: 7, start: 10, duration: 30 }],
    });
    expect(request).toEqual({
      ok: true,
      value: { planner: "local", seed: 3, blocks: [{ x: 0, y: 7, start: 10, duration: 30 }] },
    });
  });

  it.each([
    [null, "body"],
    [{ planner: "astar", seed: 1, blocks: [] }, "planner"],
    [{ planner: "global", seed: -1, blocks: [] }, "seed"],
    [{ planner: "global", seed: 1.5, blocks: [] }, "seed"],
    [{ planner: "global", seed: 1, blocks: "x" }, "blocks"],
    [{ planner: "global", seed: 1, blocks: [{ x: 0, y: 7, start: 0, duration: 0 }] }, "duration"],
    [{ planner: "global", seed: 1, blocks: [{ x: 0, y: 7, start: 500, duration: 5 }] }, "start"],
    [
      { planner: "global", seed: 1, blocks: Array(5).fill({ x: 0, y: 7, start: 0, duration: 5 }) },
      "blocks",
    ],
  ])("rejects %j", (body, field) => {
    const request = parseRunRequest(body);
    expect(request.ok).toBe(false);
    if (!request.ok) expect(request.error).toContain(field);
  });
});

describe("cliArguments", () => {
  it("uses the fixed release scenario and passes each block", () => {
    expect(
      cliArguments(
        { planner: "global", seed: 2, blocks: [{ x: 0, y: 7, start: 10, duration: 30 }] },
        "out.json",
      ),
    ).toEqual([
      "--planner",
      "global",
      "--robots",
      "8",
      "--ticks",
      "400",
      "--failures",
      "10",
      "--seed",
      "2",
      "--trace",
      "out.json",
      "--block",
      "0,7,10,30",
    ]);
  });
});

describe("runSimulation", () => {
  it("reports a missing engine build", async () => {
    const result = await runSimulation(
      { planner: "global", seed: 1, blocks: [] },
      { executable: "definitely-missing-fleetsim", workDir: "." },
    );
    expect(result.status).toBe(503);
  });
});
