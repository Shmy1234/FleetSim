import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCENARIO = ["--robots", "8", "--ticks", "400", "--failures", "10"];
const BENCH_SEEDS = 5;
const DEMO_SEED = 1;
const PLANNERS = ["global", "local"];

export const DEMO_USAGE =
  "Usage: node tools/demo.mjs [--no-serve]\n" +
  "Build C++ simulations, publish seeded traces and benchmarks, then open the replay.\n" +
  "Requires CMake, a C++20 compiler and Node.js. Installs locked web dependencies if missing.";

export function parseDemoArgs(flags) {
  let help = false;
  let serve = true;
  for (const flag of flags) {
    if (flag === "--help") {
      help = true;
    } else if (flag === "--no-serve") {
      serve = false;
    } else {
      throw new Error(`Unknown option "${flag}". Use --help.`);
    }
  }
  return { help, serve };
}

function manifest() {
  return {
    traces: PLANNERS.map((planner) => ({
      id: `${planner}-${DEMO_SEED}`,
      planner,
      seed: DEMO_SEED,
      file: `trace-${planner}-${DEMO_SEED}.json`,
    })),
    bench: "bench.json",
  };
}

export function validateStagedTrace(raw, expectedPlanner, expectedSeed) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Staged trace for ${expectedPlanner} is not valid JSON.`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Staged trace for ${expectedPlanner} is not a JSON object.`);
  }
  if (parsed.planner !== expectedPlanner || parsed.seed !== expectedSeed) {
    throw new Error(
      `Staged trace metadata mismatch: expected ${expectedPlanner} seed ${expectedSeed}.`,
    );
  }
  if (!Array.isArray(parsed.frames) || parsed.frames.length === 0) {
    throw new Error(`Staged trace for ${expectedPlanner} has no frames.`);
  }
  return parsed;
}

export function validateStagedBench(raw, expectedSeeds = BENCH_SEEDS) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Staged benchmark output is not valid JSON.");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Staged benchmark output is not a JSON object.");
  }
  if (
    !Number.isInteger(parsed.seeds) ||
    parsed.seeds !== expectedSeeds ||
    !Array.isArray(parsed.runs)
  ) {
    throw new Error(`Expected benchmark output with ${expectedSeeds} paired seeds.`);
  }
  const seen = new Set();
  for (const run of parsed.runs) {
    if (typeof run !== "object" || run === null) {
      throw new Error("Expected benchmark runs to be objects paired by seed.");
    }
    const key = `${run.planner}-${run.seed}`;
    if (
      !PLANNERS.includes(run.planner) ||
      !Number.isInteger(run.seed) ||
      run.seed < 1 ||
      run.seed > expectedSeeds ||
      seen.has(key)
    ) {
      throw new Error("Expected unique local and global runs paired by seed.");
    }
    seen.add(key);
  }
  if (seen.size !== expectedSeeds * PLANNERS.length) {
    throw new Error(`Expected ${expectedSeeds} complete local/global seed pairs.`);
  }
  return parsed;
}

function buildEngine(root, run) {
  const build = join(root, "build", "demo");
  run("cmake", [
    "-S",
    root,
    "-B",
    build,
    "-DCMAKE_BUILD_TYPE=Release",
    "-DFLEETSIM_BUILD_TESTS=OFF",
    "-DCMAKE_MSVC_RUNTIME_LIBRARY=MultiThreaded",
  ]);
  run("cmake", [
    "--build",
    build,
    "--config",
    "Release",
    "--target",
    "fleetsim_cli",
    "fleetsim_bench",
  ]);
}

export function generateDemo({ root, run, executable }) {
  buildEngine(root, run);
  mkdirSync(join(root, "artifacts"), { recursive: true });
  const staged = mkdtempSync(join(root, "artifacts", "demo-"));
  const library = manifest();
  for (const entry of library.traces) {
    const outPath = join(staged, entry.file);
    run(executable("fleetsim_cli"), [
      "--planner",
      entry.planner,
      ...SCENARIO,
      "--seed",
      String(entry.seed),
      "--trace",
      outPath,
    ]);
    if (!existsSync(outPath)) {
      throw new Error(`fleetsim_cli did not write ${entry.file}.`);
    }
    validateStagedTrace(readFileSync(outPath, "utf8"), entry.planner, entry.seed);
  }
  const bench = run(executable("fleetsim_bench"), [...SCENARIO, "--seeds", String(BENCH_SEEDS)]);
  validateStagedBench(bench, BENCH_SEEDS);
  writeFileSync(join(staged, "bench.json"), bench);
  const published = join(root, "web", "public", "data");
  mkdirSync(published, { recursive: true });
  for (const file of [...library.traces.map((entry) => entry.file), "bench.json"]) {
    copyFileSync(join(staged, file), join(published, file));
  }
  writeFileSync(join(published, "manifest.json"), JSON.stringify(library, null, 2) + "\n");
  return published;
}

export function nativeExecutable(root, name, platform = process.platform) {
  const suffix = platform === "win32" ? ".exe" : "";
  const candidates = [
    join(root, "build", "demo", "Release", name + suffix),
    join(root, "build", "demo", name + suffix),
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      `Native binary ${name} was not produced. Checked: ${candidates.join(", ")}. ` +
        "Ensure CMake 3.20+ and a C++20 compiler are installed, or run inside the repository devcontainer.",
    );
  }
  return found;
}

function commandRunner(root) {
  return (command, args) => {
    const result = spawnSync(command, args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    });
    if (result.error?.code === "ENOENT") {
      throw new Error(
        `${command} is unavailable. Install CMake 3.20+ and a C++20 compiler, or use the repository devcontainer.`,
      );
    }
    if (result.error || result.status !== 0) {
      throw new Error(
        `${command} failed: ${result.error?.message ?? ((result.stderr + result.stdout).trim() || String(result.status))}`,
      );
    }
    return result.stdout;
  };
}

function serveDemo(root, vite) {
  if (!existsSync(vite)) {
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    const install = spawnSync(npm, ["ci"], {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    if (install.error || install.status !== 0)
      throw new Error("npm ci failed. Check npm output above.");
  }
  const server = spawnSync(process.execPath, [vite, "--host", "127.0.0.1", "--open"], {
    cwd: root,
    stdio: "inherit",
  });
  if (server.error || server.status !== 0)
    throw new Error(server.error?.message ?? "Demo server stopped with an error.");
}

function startDemo() {
  const options = parseDemoArgs(process.argv.slice(2));
  if (options.help) {
    console.log(DEMO_USAGE);
    return;
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const vite = join(root, "node_modules/vite/bin/vite.js");
  console.log("Generating native simulation traces and paired benchmark runs...");
  const published = generateDemo({
    root,
    run: commandRunner(root),
    executable: (name) => nativeExecutable(root, name),
  });
  console.log(`Demo data: ${published}`);
  if (!options.serve) return;
  serveDemo(root, vite);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    startDemo();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
