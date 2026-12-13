import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const GRID = {
  planners: ["local", "global"],
  robots: [4, 8, 12],
  failures: [0, 5, 10],
  seeds: [1, 2],
  ticks: 400,
};

export function runId({ planner, robots, failures, seed }) {
  return `${planner}-r${robots}-f${failures}-s${seed}`;
}

export function gridEntries(grid = GRID) {
  const entries = [];
  for (const robots of grid.robots)
    for (const failures of grid.failures)
      for (const seed of grid.seeds)
        for (const planner of grid.planners)
          entries.push({ planner, robots, failures, seed, ticks: grid.ticks });
  return entries;
}

function engine(repo) {
  const suffix = process.platform === "win32" ? ".exe" : "";
  const candidates = [
    join(repo, "build", "demo", "Release", `fleetsim_cli${suffix}`),
    join(repo, "build", "demo", `fleetsim_cli${suffix}`),
    join(repo, "build", `fleetsim_cli${suffix}`),
  ];
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error(`fleetsim_cli not found. Run node tools/demo.mjs --no-serve first.`);
  return found;
}

function main() {
  const site = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const repo = resolve(site, "..");
  const cli = engine(repo);
  const out = join(site, "data", "runs");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const staged = mkdtempSync(join(repo, "artifacts", "runs-"));
  const index = [];
  for (const entry of gridEntries()) {
    const id = runId(entry);
    const tracePath = join(staged, `${id}.trace.json`);
    const args = ["--planner", entry.planner, "--robots", String(entry.robots), "--ticks", String(entry.ticks), "--failures", String(entry.failures), "--seed", String(entry.seed), "--trace", tracePath];
    const result = spawnSync(cli, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (result.status !== 0) throw new Error(`${id} failed: ${result.stderr || result.status}`);
    const metrics = JSON.parse(result.stdout);
    const trace = JSON.parse(readFileSync(tracePath, "utf8"));
    const summary = { id, ...entry, label: "simulated", command: `fleetsim_cli ${args.slice(0, -2).join(" ")}`, metrics };
    writeFileSync(join(out, `${id}.json`), JSON.stringify({ ...summary, trace }));
    index.push(summary);
  }
  rmSync(staged, { recursive: true, force: true });
  writeFileSync(join(out, "index.json"), JSON.stringify({ label: "simulated", map: "warehouse 16x11", grid: GRID, runs: index }, null, 1) + "\n");
  console.log(`wrote ${index.length} runs to ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
