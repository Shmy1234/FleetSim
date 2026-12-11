import { describe, expect, it } from "vitest";
import {
  DataError,
  MissingDataError,
  fetchJson,
  parseBench,
  parseManifest,
  parseTrace,
} from "./data";
import { benchFixture, manifestFixture, traceFixture } from "./fixtures";

describe("parseTrace", () => {
  it("reads frames, robots, walls and failures", () => {
    const trace = parseTrace(traceFixture);
    expect(trace.width).toBe(3);
    expect(trace.walls).toEqual([[1, 0]]);
    expect(trace.frames).toHaveLength(2);
    expect(trace.frames[1]?.robots[0]).toEqual({
      position: [0, 1],
      mode: "to_pickup",
      broken: false,
      slowed: true,
      goal: [2, 0],
    });
    expect(trace.failures[0]?.kind).toBe("blocked_aisle");
  });

  it("reads idle robots with null goals", () => {
    const idleTrace = structuredClone(traceFixture);
    idleTrace.frames[0] = {
      ...traceFixture.frames[0]!,
      robots: [{ p: [0, 0], m: "idle", b: 1, s: 0, g: null as unknown as number[] }],
    };
    const parsed = parseTrace(idleTrace);
    expect(parsed.frames[0]?.robots[0]).toEqual({
      position: [0, 0],
      mode: "idle",
      broken: true,
      slowed: false,
      goal: null,
    });
  });

  it("rejects an unknown robot mode", () => {
    const broken = structuredClone(traceFixture);
    broken.frames[0]!.robots[0]!.m = "flying";
    expect(() => parseTrace(broken)).toThrow(DataError);
  });

  it("rejects unknown failure kinds and malformed cell tuples", () => {
    const badFailure = {
      ...traceFixture,
      failures: [{ kind: "power_outage", start: 1, duration: 2, robot: 0, cell: [0, 0] }],
    };
    expect(() => parseTrace(badFailure)).toThrow(DataError);

    const badWall = { ...traceFixture, walls: [[1]] };
    expect(() => parseTrace(badWall)).toThrow(DataError);
    expect(() => parseTrace(null)).toThrow(DataError);
    expect(() => parseTrace({ ...traceFixture, width: Number.NaN })).toThrow(DataError);
  });

  it("rejects a trace without frames", () => {
    expect(() => parseTrace({ ...traceFixture, frames: [] })).toThrow(DataError);
  });
});

describe("parseManifest and parseBench", () => {
  it("reads the manifest and allows null bench", () => {
    expect(parseManifest(manifestFixture).traces[0]?.file).toBe("trace-local-7.json");
    expect(parseManifest({ traces: [], bench: null })).toEqual({ traces: [], bench: null });
    expect(() => parseManifest({ traces: "invalid", bench: null })).toThrow(DataError);
    expect(() => parseManifest({ traces: [], bench: 42 })).toThrow(DataError);
  });

  it("reads bench runs and sums vertex and edge collisions", () => {
    const withCollisions = structuredClone(benchFixture);
    withCollisions.runs[0]!.metrics.vertex_collisions = 2;
    withCollisions.runs[0]!.metrics.edge_collisions = 3;
    const bench = parseBench(withCollisions);
    expect(bench.runs).toHaveLength(4);
    expect(bench.runs[0]).toMatchObject({ planner: "local", tasksCompleted: 10, collisions: 5 });
  });

  it("rejects invalid benchmark payloads", () => {
    expect(() => parseBench([])).toThrow(DataError);
    expect(() => parseBench({ ...benchFixture, runs: "none" })).toThrow(DataError);
    const badWall = structuredClone(benchFixture);
    badWall.runs[0]!.wall_ms = Number.POSITIVE_INFINITY;
    expect(() => parseBench(badWall)).toThrow(DataError);
  });
});

describe("fetchJson", () => {
  it("reports a missing file as missing data", async () => {
    const fetcher = async () => new Response("", { status: 404 });
    await expect(fetchJson(fetcher, "data/manifest.json")).rejects.toThrow(MissingDataError);
  });

  it("reports a server error as a data error", async () => {
    const fetcher = async () => new Response("", { status: 500 });
    await expect(fetchJson(fetcher, "data/manifest.json")).rejects.toThrow(DataError);
  });

  it("reports malformed JSON as corrupt data rather than an empty library", async () => {
    const fetcher = async () => new Response("{broken", { status: 200 });
    await expect(fetchJson(fetcher, "data/manifest.json")).rejects.toThrow(DataError);
  });

  it("returns parsed JSON", async () => {
    const fetcher = async () => new Response('{"a":1}', { status: 200 });
    await expect(fetchJson(fetcher, "x.json")).resolves.toEqual({ a: 1 });
  });
});

describe("Static hosting", () => {
  it("treats the development server HTML fallback as missing demo data", async () => {
    const fetcher = async () =>
      new Response("<!doctype html>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    await expect(fetchJson(fetcher, "data/manifest.json")).rejects.toThrow(MissingDataError);
  });
});
