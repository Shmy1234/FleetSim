import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ROWS = [
  ["Tasks completed", "simulated", (run) => run.metrics.tasks_completed],
  ["Robots replanned", "simulated", (run) => run.metrics.robots_replanned],
  ["Search expansions", "simulated", (run) => run.metrics.search_expansions],
  ["Robot wait ticks", "simulated", (run) => run.metrics.wait_ticks],
  ["Deadlocks detected", "simulated", (run) => run.metrics.deadlocks],
  ["Collisions", "simulated", (run) => run.metrics.vertex_collisions + run.metrics.edge_collisions],
  ["Wall time (ms)", "measured", (run) => run.wall_ms],
];

function validatePairs(bench) {
  if (!Number.isInteger(bench.seeds) || bench.seeds < 1 || !Array.isArray(bench.runs)) {
    throw new Error("Expected a positive seed count and paired benchmark runs.");
  }
  const seen = new Set();
  for (const run of bench.runs) {
    const key = `${run.planner}-${run.seed}`;
    if (
      !["local", "global"].includes(run.planner) ||
      !Number.isInteger(run.seed) ||
      run.seed < 1 ||
      run.seed > bench.seeds ||
      seen.has(key)
    ) {
      throw new Error("Expected unique local/global runs paired by seed.");
    }
    seen.add(key);
  }
  if (seen.size !== bench.seeds * 2)
    throw new Error("Expected complete paired runs for every seed.");
}

function summary(values) {
  if (values.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
    throw new Error("Benchmark values must be finite nonnegative numbers.");
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.length > 1
      ? values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1)
      : 0;
  return `${mean.toFixed(1)} +/- ${Math.sqrt(variance).toFixed(1)}`;
}

export function benchmarkReport(bench) {
  validatePairs(bench);
  const lines = [
    "# FleetSim benchmark results",
    "",
    `Simulated scenario: ${bench.robots} robots, ${bench.ticks} ticks, ${bench.failures} scheduled failures; ${bench.seeds} paired seeds.`,
    "Mean +/- sample standard deviation. Wall time is measured on the machine running fleetsim_bench.",
    "",
    "| Metric | Provenance | Local repair | Global replanning |",
    "| --- | --- | --- | --- |",
  ];
  for (const [label, kind, value] of ROWS) {
    const cells = ["local", "global"].map((planner) =>
      summary(bench.runs.filter((run) => run.planner === planner).map(value)),
    );
    lines.push(`| ${label} | ${kind} | ${cells.join(" | ")} |`);
  }
  lines.push(
    "",
    "These grid simulations do not establish physical-fleet performance or a general planner advantage.",
  );
  return lines.join("\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.argv[2]) throw new Error("Usage: node tools/report.mjs <bench.json>");
    process.stdout.write(benchmarkReport(JSON.parse(readFileSync(process.argv[2], "utf8"))));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
