import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const PLANNERS = ["local", "global"];

const ROWS = [
  ["Tasks completed", "simulated", (run) => requireMetric(run.metrics.tasks_completed)],
  ["Robots replanned", "simulated", (run) => requireMetric(run.metrics.robots_replanned)],
  ["Search expansions", "simulated", (run) => requireMetric(run.metrics.search_expansions)],
  ["Robot wait ticks", "simulated", (run) => requireMetric(run.metrics.wait_ticks)],
  ["Deadlocks detected", "simulated", (run) => requireMetric(run.metrics.deadlocks)],
  [
    "Collisions",
    "simulated",
    (run) =>
      requireMetric(run.metrics.vertex_collisions) + requireMetric(run.metrics.edge_collisions),
  ],
  ["Wall time (ms)", "measured", (run) => requireMetric(run.wall_ms)],
];

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireMetric(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error("Benchmark values must be finite nonnegative numbers.");
  }
  return value;
}

export function validatePairs(bench) {
  if (!isRecord(bench)) {
    throw new Error("Expected benchmark JSON object.");
  }
  if (
    !Number.isInteger(bench.robots) ||
    bench.robots < 1 ||
    !Number.isInteger(bench.ticks) ||
    bench.ticks < 1 ||
    !Number.isInteger(bench.failures) ||
    bench.failures < 0
  ) {
    throw new Error("Expected valid scenario metadata (robots, ticks, failures).");
  }
  if (!Number.isInteger(bench.seeds) || bench.seeds < 1 || !Array.isArray(bench.runs)) {
    throw new Error("Expected a positive seed count and paired benchmark runs.");
  }
  const seen = new Set();
  for (const run of bench.runs) {
    if (!isRecord(run) || !isRecord(run.metrics)) {
      throw new Error("Expected each benchmark run to include a metrics object.");
    }
    const key = `${run.planner}-${run.seed}`;
    if (
      !PLANNERS.includes(run.planner) ||
      !Number.isInteger(run.seed) ||
      run.seed < 1 ||
      run.seed > bench.seeds ||
      seen.has(key)
    ) {
      throw new Error("Expected unique local/global runs paired by seed.");
    }
    seen.add(key);
  }
  if (seen.size !== bench.seeds * PLANNERS.length) {
    throw new Error("Expected complete paired runs for every seed.");
  }
}

function summary(values) {
  const checked = values.map(requireMetric);
  const mean = checked.reduce((sum, value) => sum + value, 0) / checked.length;
  const variance =
    checked.length > 1
      ? checked.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (checked.length - 1)
      : 0;
  return `${mean.toFixed(1)} +/- ${Math.sqrt(variance).toFixed(1)}`;
}

export function benchmarkReport(bench) {
  validatePairs(bench);
  const ordered = [...bench.runs].sort(
    (a, b) => a.seed - b.seed || a.planner.localeCompare(b.planner),
  );
  const lines = [
    "# FleetSim benchmark results",
    "",
    `Simulated scenario: ${bench.robots} robots, ${bench.ticks} ticks, ${bench.failures} scheduled failures; ${bench.seeds} paired seeds.`,
    "Mean +/- sample standard deviation. Wall time is measured on the machine running fleetsim_bench.",
    "",
    "| Metric | Provenance | Local repair | Global replanning |",
    "| --- | --- | --- | --- |",
  ];
  for (const [label, kind, extract] of ROWS) {
    const cells = PLANNERS.map((planner) =>
      summary(ordered.filter((run) => run.planner === planner).map(extract)),
    );
    lines.push(`| ${label} | ${kind} | ${cells.join(" | ")} |`);
  }
  lines.push(
    "",
    "These grid simulations do not establish physical-fleet performance or a general planner advantage.",
  );
  return lines.join("\n") + "\n";
}

export function readBenchFile(filePath) {
  let raw;
  try {
    raw = readFileSync(filePath, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") {
      throw new Error(
        `Benchmark file not found: ${filePath}. Run node tools/demo.mjs --no-serve first.`,
      );
    }
    throw error;
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Benchmark file is not valid JSON: ${filePath}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.argv[2]) throw new Error("Usage: node tools/report.mjs <bench.json>");
    process.stdout.write(benchmarkReport(readBenchFile(process.argv[2])));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
