import type { BenchRun } from "./data";

export interface Summary {
  mean: number;
  std: number;
  n: number;
}

export function summarize(values: readonly number[]): Summary {
  const n = values.length;
  if (n === 0) {
    return { mean: 0, std: 0, n: 0 };
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / n;
  const variance =
    n > 1 ? values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1) : 0;
  return { mean, std: Math.sqrt(variance), n };
}

export type BenchMetric = Exclude<keyof BenchRun, "planner" | "seed">;

export function summarizeByPlanner(
  runs: readonly BenchRun[],
  metric: BenchMetric,
): Map<string, Summary> {
  const groups = new Map<string, number[]>();
  for (const run of runs) {
    const values = groups.get(run.planner) ?? [];
    values.push(run[metric]);
    groups.set(run.planner, values);
  }
  return new Map([...groups].map(([planner, values]) => [planner, summarize(values)]));
}

export function pairedDifference(
  runs: readonly BenchRun[],
  metric: BenchMetric,
  first: string,
  second: string,
): Summary {
  const bySeed = new Map<number, Partial<Record<string, number>>>();
  for (const run of runs) {
    bySeed.set(run.seed, { ...bySeed.get(run.seed), [run.planner]: run[metric] });
  }
  const differences: number[] = [];
  for (const pair of bySeed.values()) {
    const a = pair[first];
    const b = pair[second];
    if (a !== undefined && b !== undefined) {
      differences.push(a - b);
    }
  }
  return summarize(differences);
}

export function formatNumber(value: number): string {
  if (Math.abs(value) >= 1000) {
    return Math.round(value).toLocaleString("en-US");
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
