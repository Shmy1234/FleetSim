import { readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export function buildManifest(files, hasBench) {
  const traces = files
    .map((file) => /^trace-(local|global)-(\d+)\.json$/.exec(file))
    .filter((match) => match !== null)
    .map((match) => ({
      id: `${match[1]}-${match[2]}`,
      planner: match[1],
      seed: Number(match[2]),
      file: match[0],
    }))
    .sort((a, b) => a.seed - b.seed || a.planner.localeCompare(b.planner));
  return { traces, bench: hasBench ? "bench.json" : null };
}

const directory = process.argv[2];
if (directory) {
  const manifest = buildManifest(readdirSync(directory), existsSync(join(directory, "bench.json")));
  writeFileSync(join(directory, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`manifest: ${manifest.traces.length} traces, bench ${manifest.bench ?? "none"}`);
}
