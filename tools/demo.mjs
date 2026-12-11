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

function manifest() {
  return {
    traces: ["global", "local"].map((planner) => ({
      id: `${planner}-1`,
      planner,
      seed: 1,
      file: `trace-${planner}-1.json`,
    })),
    bench: "bench.json",
  };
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
    run(executable("fleetsim_cli"), [
      "--planner",
      entry.planner,
      ...SCENARIO,
      "--seed",
      "1",
      "--trace",
      join(staged, entry.file),
    ]);
    JSON.parse(readFileSync(join(staged, entry.file), "utf8"));
  }
  const bench = run(executable("fleetsim_bench"), [...SCENARIO, "--seeds", "5"]);
  JSON.parse(bench);
  writeFileSync(join(staged, "bench.json"), bench);
  const published = join(root, "web", "public", "data");
  mkdirSync(published, { recursive: true });
  for (const file of [...library.traces.map((entry) => entry.file), "bench.json"]) {
    copyFileSync(join(staged, file), join(published, file));
  }
  writeFileSync(join(published, "manifest.json"), JSON.stringify(library, null, 2) + "\n");
  return published;
}

function nativeExecutable(root, name) {
  const suffix = process.platform === "win32" ? ".exe" : "";
  const candidates = [
    join(root, "build/demo/Release", name + suffix),
    join(root, "build/demo", name + suffix),
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error(`CMake did not produce ${name}. Check the build output.`);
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
        `${command} is unavailable. Use the repository devcontainer with CMake and a C++20 compiler.`,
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
  const flags = process.argv.slice(2);
  if (flags.includes("--help")) {
    console.log(
      "Usage: node tools/demo.mjs [--no-serve]\nBuild C++ simulations, publish seeded traces and benchmarks, then open the replay.\nRequires CMake, a C++20 compiler and Node.js. Installs locked web dependencies if missing.",
    );
    return;
  }
  if (flags.some((flag) => flag !== "--no-serve")) throw new Error("Unknown option. Use --help.");
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const vite = join(root, "node_modules/vite/bin/vite.js");
  console.log("Generating native simulation traces and paired benchmark runs...");
  const published = generateDemo({
    root,
    run: commandRunner(root),
    executable: (name) => nativeExecutable(root, name),
  });
  console.log(`Demo data: ${published}`);
  if (flags.includes("--no-serve")) return;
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
