import { describe, expect, it } from "vitest";
import { buildManifest } from "./build-manifest.mjs";

describe("buildManifest", () => {
  it("lists trace files sorted by seed then planner and ignores other files", () => {
    const manifest = buildManifest(
      ["trace-local-2.json", "bench.json", "trace-global-1.json", "trace-local-1.json", "x.txt"],
      true,
    );
    expect(manifest.traces.map((trace) => trace.id)).toEqual(["global-1", "local-1", "local-2"]);
    expect(manifest.bench).toBe("bench.json");
  });

  it("reports no bench when absent", () => {
    expect(buildManifest([], false)).toEqual({ traces: [], bench: null });
  });
});
