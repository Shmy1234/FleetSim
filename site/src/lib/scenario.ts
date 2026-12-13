import { GRID, RUNS, type Planner, type RunSummary } from "./runs";

export type ScenarioDraft = { robots?: number; failures?: number; planner?: Planner; seed?: number; compare: boolean };

const WORD_NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, fifteen: 15, twenty: 20 };

function number(token: string | undefined): number | undefined {
  if (!token) return undefined;
  const lower = token.toLowerCase();
  if (lower in WORD_NUMBERS) return WORD_NUMBERS[lower];
  const parsed = Number.parseInt(lower, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

const NUM = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|fifteen|twenty)";

export function parseScenario(text: string): ScenarioDraft {
  const lower = text.toLowerCase();
  const draft: ScenarioDraft = { compare: false };
  const robots = lower.match(new RegExp(`${NUM}\\s*(?:robots?|bots?|amrs?|vehicles?|agents?)`));
  if (robots) draft.robots = number(robots[1]);
  else if (/\b(small|tiny) fleet\b/.test(lower)) draft.robots = 4;
  else if (/\b(large|big|crowded|busy) (fleet|floor|warehouse)\b/.test(lower)) draft.robots = 12;
  const failures = lower.match(new RegExp(`${NUM}\\s*(?:failures?|faults?|breakdowns?|incidents?|disruptions?)`));
  if (failures) draft.failures = number(failures[1]);
  else if (/\b(no|zero|without) (failures?|faults?|breakdowns?)\b|\b(calm|clean|fault-free|baseline)\b/.test(lower)) draft.failures = 0;
  else if (/\b(heavy|many|lots of|chaotic|frequent|worst)\b/.test(lower)) draft.failures = 10;
  else if (/\b(a few|some|light|occasional|blocked aisles?|breakdowns?)\b/.test(lower)) draft.failures = 5;
  const local = /\blocal\b|\brepair\b/.test(lower);
  const global = /\bglobal\b|\breplan/.test(lower);
  if (local && !global) draft.planner = "local";
  if (global && !local) draft.planner = "global";
  draft.compare = (local && global) || /\b(compare|versus|vs\.?|which planner|better)\b/.test(lower);
  const seed = lower.match(/seed\s*#?\s*(\d+)/);
  if (seed) draft.seed = number(seed[1]);
  return draft;
}

export type Mapping = { run: RunSummary; assumed: string[]; adjusted: string[] };

const DEFAULTS = { robots: 8, failures: 5, planner: "local" as Planner, seed: 1 };

function closest(values: number[], wanted: number): number {
  return values.reduce((best, value) => (Math.abs(value - wanted) < Math.abs(best - wanted) ? value : best), values[0] ?? wanted);
}

export function mapToRun(draft: ScenarioDraft, runs: RunSummary[] = RUNS): Mapping {
  const assumed: string[] = [];
  const adjusted: string[] = [];
  const robotsWanted = draft.robots ?? DEFAULTS.robots;
  const failuresWanted = draft.failures ?? DEFAULTS.failures;
  const planner = draft.planner ?? DEFAULTS.planner;
  const seedWanted = draft.seed ?? DEFAULTS.seed;
  if (draft.robots === undefined) assumed.push(`${DEFAULTS.robots} robots`);
  if (draft.failures === undefined) assumed.push(`${DEFAULTS.failures} failures`);
  if (draft.planner === undefined) assumed.push("local repair");
  const robots = closest(GRID.robots, robotsWanted);
  const failures = closest(GRID.failures, failuresWanted);
  const seed = GRID.seeds.includes(seedWanted) ? seedWanted : DEFAULTS.seed;
  if (robots !== robotsWanted) adjusted.push(`${robotsWanted} robots became ${robots}, the nearest seeded fleet size`);
  if (failures !== failuresWanted) adjusted.push(`${failuresWanted} failures became ${failures}, the nearest seeded failure count`);
  if (seed !== seedWanted) adjusted.push(`seed ${seedWanted} became seed ${seed}`);
  const run = runs.find((candidate) => candidate.planner === planner && candidate.robots === robots && candidate.failures === failures && candidate.seed === seed) ?? runs[0];
  if (!run) throw new Error("The run library is empty");
  return { run, assumed, adjusted };
}

export function describeDraft(draft: ScenarioDraft, mapping: Mapping): string {
  const { run } = mapping;
  const planner = run.planner === "local" ? "local repair" : "global replanning";
  return `${run.robots} robots on the 16 by 11 warehouse for ${run.ticks} ticks, ${run.failures} scheduled failures, ${planner}, seed ${run.seed}${draft.compare ? ", compared with the other planner" : ""}.`;
}
