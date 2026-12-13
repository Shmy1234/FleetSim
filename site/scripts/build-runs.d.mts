export type GridEntry = { planner: "local" | "global"; robots: number; failures: number; seed: number };
export const GRID: { planners: ("local" | "global")[]; robots: number[]; failures: number[]; seeds: number[]; ticks: number };
export function runId(entry: GridEntry): string;
export function gridEntries(grid?: typeof GRID): GridEntry[];
