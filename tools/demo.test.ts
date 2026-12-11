import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEMO_USAGE,
  generateDemo,
  nativeExecutable,
  parseDemoArgs,
  validateStagedBench,
  validateStagedTrace,
} from "./demo.mjs";

function workspace() {
  const root = mkdtempSync(join(tmpdir(), "fleetsim-demo-"));
  mkdirSync(join(root, "web", "public", "data"), { recursive: true });
  writeFileSync(join(root, "web", "public", "data", "manifest.json"), "old manifest");
  return root;
}

function validBenchJson(seeds = 5) {
  const runs = Array.from({ length: seeds }, (_, index) => index + 1).flatMap((seed) => [
    { planner: "local", seed },
    { planner: "global", seed },
  ]);
  return JSON.stringify({ seeds, runs });
}

describe("parseDemoArgs", () => {
  it("parses default, --no-serve, and --help flags", () => {
    expect(parseDemoArgs([])).toEqual({ help: false, serve: true });
    expect(parseDemoArgs(["--no-serve"])).toEqual({ help: false, serve: false });
    expect(parseDemoArgs(["--help"])).toEqual({ help: true, serve: true });
  });

  it("rejects unknown options with actionable guidance", () => {
    expect(() => parseDemoArgs(["--bogus"])).toThrow(/Unknown option "--bogus"/);
  });
});

describe("nativeExecutable", () => {
  it("prefers the Release directory and supports single-config layouts", () => {
    const root = workspace();
    const singleDir = join(root, "build", "demo");
    const releaseDir = join(root, "build", "demo", "Release");
    mkdirSync(singleDir, { recursive: true });
    writeFileSync(join(singleDir, "fleetsim_cli"), "");
    expect(nativeExecutable(root, "fleetsim_cli", "linux")).toBe(join(singleDir, "fleetsim_cli"));

    mkdirSync(releaseDir, { recursive: true });
    writeFileSync(join(releaseDir, "fleetsim_cli.exe"), "");
    expect(nativeExecutable(root, "fleetsim_cli", "win32")).toBe(
      join(releaseDir, "fleetsim_cli.exe"),
    );
  });

  it("reports checked paths and toolchain guidance when a binary is missing", () => {
    const root = workspace();
    expect(() => nativeExecutable(root, "fleetsim_bench", "linux")).toThrow(
      /Native binary fleetsim_bench was not produced[\s\S]*Checked:[\s\S]*devcontainer/,
    );
  });
});

describe("staged output validation", () => {
  it("rejects corrupt, mismatched, or frameless trace JSON", () => {
    expect(() => validateStagedTrace("{bad", "local", 1)).toThrow(/not valid JSON/);
    expect(() => validateStagedTrace("[]", "local", 1)).toThrow(/JSON object/);
    expect(() =>
      validateStagedTrace(
        JSON.stringify({ planner: "global", seed: 1, frames: [{ t: 0 }] }),
        "local",
        1,
      ),
    ).toThrow(/metadata mismatch/);
    expect(() =>
      validateStagedTrace(JSON.stringify({ planner: "local", seed: 1, frames: [] }), "local", 1),
    ).toThrow(/no frames/);
  });

  it("rejects incomplete or invalid paired benchmark outputs", () => {
    expect(() => validateStagedBench("{bad", 2)).toThrow(/not valid JSON/);
    expect(() => validateStagedBench(JSON.stringify({ seeds: 1, runs: [] }), 2)).toThrow(
      /2 paired seeds/,
    );
    expect(() =>
      validateStagedBench(
        JSON.stringify({
          seeds: 2,
          runs: [
            { planner: "local", seed: 1 },
            { planner: "global", seed: 1 },
            { planner: "local", seed: 2 },
          ],
        }),
        2,
      ),
    ).toThrow(/complete local\/global seed pairs/);
    expect(() =>
      validateStagedBench(
        JSON.stringify({
          seeds: 1,
          runs: [
            { planner: "local", seed: 1 },
            { planner: "local", seed: 1 },
          ],
        }),
        1,
      ),
    ).toThrow(/unique local and global/);
  });
});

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

  it("retains published data if staged benchmark pairs are incomplete", () => {
    const root = workspace();
    const run = (command: string, args: string[]) => {
      if (command === "fleetsim_bench") {
        return JSON.stringify({ seeds: 5, runs: [{ planner: "local", seed: 1 }] });
      }
      const trace = args.indexOf("--trace");
      const planner = args[args.indexOf("--planner") + 1];
      if (trace >= 0) {
        writeFileSync(args[trace + 1]!, JSON.stringify({ planner, seed: 1, frames: [{ t: 0 }] }));
      }
      return "";
    };
    expect(() => generateDemo({ root, run, executable: (name: string) => name })).toThrow(
      /complete local\/global seed pairs/,
    );
    expect(readFileSync(join(root, "web/public/data/manifest.json"), "utf8")).toBe("old manifest");
  });

  it("publishes both native traces and benchmark only after all runs succeed", () => {
    const root = workspace();
    const benchJson = validBenchJson(5);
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

describe("demo CLI entrypoint", () => {
  const script = resolve("tools", "demo.mjs");

  it("prints help text and exits zero on --help", () => {
    const result = spawnSync(process.execPath, [script, "--help"], { encoding: "utf8" });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(DEMO_USAGE);
  });

  it("exits non-zero with a clear error for unknown flags", () => {
    const result = spawnSync(process.execPath, [script, "--invalid"], { encoding: "utf8" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Unknown option "--invalid"');
  });
});
