import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateDemo } from "./demo.mjs";

function workspace() {
  const root = mkdtempSync(join(tmpdir(), "fleetsim-demo-"));
  mkdirSync(join(root, "web", "public", "data"), { recursive: true });
  writeFileSync(join(root, "web", "public", "data", "manifest.json"), "old manifest");
  return root;
}

describe("generateDemo", () => {
  it("retains published data if a native simulation fails", () => {
    const root = workspace();
    const run = (_command: string, args: string[]) => {
      if (args.includes("--planner")) throw new Error("native simulation failed");
      return "";
    };
    expect(() => generateDemo({ root, run, executable: (name: string) => name })).toThrow(
      "native simulation failed",
    );
    expect(readFileSync(join(root, "web/public/data/manifest.json"), "utf8")).toBe("old manifest");
  });

  it("publishes both native traces and benchmark only after all runs succeed", () => {
    const root = workspace();
    const pairedRuns = [1, 2, 3, 4, 5].flatMap((seed) => [
      { planner: "local", seed },
      { planner: "global", seed },
    ]);
    const benchJson = JSON.stringify({ seeds: 5, runs: pairedRuns });
    const run = (command: string, args: string[]) => {
      if (command === "fleetsim_bench") return benchJson;
      const trace = args.indexOf("--trace");
      const planner = args[args.indexOf("--planner") + 1];
      if (trace >= 0) {
        writeFileSync(args[trace + 1]!, JSON.stringify({ planner, seed: 1, frames: [{ t: 0 }] }));
      }
      return "";
    };
    generateDemo({ root, run, executable: (name: string) => name });
    const directory = join(root, "web/public/data");
    const manifest = JSON.parse(readFileSync(join(directory, "manifest.json"), "utf8"));
    expect(manifest.traces.map((trace: { id: string }) => trace.id)).toEqual([
      "global-1",
      "local-1",
    ]);
    expect(readFileSync(join(directory, "bench.json"), "utf8")).toBe(benchJson);
  });
});
