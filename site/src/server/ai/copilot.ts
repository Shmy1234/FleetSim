import { analyzeBottlenecks, type Bottlenecks } from "@/lib/bottlenecks";
import { findRun, pairOf, plannerLabel, runTitle, type RunSummary, type Trace } from "@/lib/runs";
import { mapToRun, parseScenario, type Mapping, type ScenarioDraft } from "@/lib/scenario";

export type Citation = { n: number; label: string; href: string };
export type Briefing = { run: RunSummary; draft: ScenarioDraft; mapping: Mapping | null; lines: string[]; citations: Citation[] };

const KIND_LABEL = { breakdown: "breakdown", blocked_aisle: "blocked aisle", slowed: "slowdown" } as const;

function cellText(cell: readonly [number, number]): string {
  return `(${cell[0]}, ${cell[1]})`;
}

export function chooseRun(question: string, contextRunId?: string | null): { run: RunSummary; draft: ScenarioDraft; mapping: Mapping | null } {
  const draft = parseScenario(question);
  const context = contextRunId ? findRun(contextRunId) : undefined;
  const specific = draft.robots !== undefined || draft.failures !== undefined || draft.seed !== undefined;
  if (context && !specific) {
    const run = draft.planner && draft.planner !== context.planner ? (pairOf(context) ?? context) : context;
    return { run, draft, mapping: null };
  }
  const mapping = mapToRun(draft);
  return { run: mapping.run, draft, mapping };
}

export function brief(question: string, contextRunId: string | null | undefined, traces: { run: Trace; pair: Trace | null }): Briefing {
  const { run, draft, mapping } = chooseRun(question, contextRunId);
  const citations: Citation[] = [];
  const cite = (label: string, href: string) => {
    const existing = citations.find((citation) => citation.href === href);
    if (existing) return `[${existing.n}]`;
    const n = citations.length + 1;
    citations.push({ n, label, href });
    return `[${n}]`;
  };
  const lines: string[] = [];
  const runRef = cite(`${run.id} scenario`, `/app/scenarios/${run.id}`);
  if (mapping) {
    lines.push(`Drafted scenario: ${run.robots} robots, ${run.failures} scheduled failures, ${plannerLabel[run.planner].toLowerCase()}, seed ${run.seed}, ${run.ticks} ticks. The nearest seeded run is ${run.id} ${runRef}.`);
    if (mapping.assumed.length) lines.push(`Not stated, so assumed: ${mapping.assumed.join(", ")}.`);
    if (mapping.adjusted.length) lines.push(`Adjusted to the seeded grid: ${mapping.adjusted.join("; ")}.`);
  } else {
    lines.push(`Run: ${runTitle(run)} ${runRef}.`);
  }
  const m = run.metrics;
  lines.push(`It completed ${m.tasks_completed} of ${m.tasks_generated} tasks in ${m.ticks} ticks, with ${m.wait_ticks} robot wait ticks, ${m.robots_replanned} robots replanned, ${m.deadlocks} deadlocks and ${m.vertex_collisions + m.edge_collisions} collisions ${runRef}.`);
  const facts: Bottlenecks = analyzeBottlenecks(traces.run);
  const hot = facts.hotCells[0];
  if (hot) {
    const ref = cite(`Replay at tick ${hot.firstTick}`, `/app/replay/${run.id}?t=${hot.firstTick}`);
    lines.push(`Main bottleneck: cell ${cellText(hot.cell)}, where robots waited ${hot.waits} ticks between ticks ${hot.firstTick} and ${hot.lastTick} ${ref}.`);
  }
  if (facts.peak) {
    const ref = cite(`Replay at tick ${facts.peak.start}`, `/app/replay/${run.id}?t=${facts.peak.start}`);
    lines.push(`Waiting peaked between ticks ${facts.peak.start} and ${facts.peak.end}: ${facts.peak.waits} robot wait ticks in that window ${ref}.`);
    for (const failure of facts.failuresInPeak.slice(0, 2)) {
      lines.push(`That window overlaps a ${KIND_LABEL[failure.kind]} at ${cellText(failure.cell)} from tick ${failure.start} for ${failure.duration} ticks ${ref}.`);
    }
  }
  if (facts.longestStall && facts.longestStall.end - facts.longestStall.start >= 20) {
    const ref = cite(`Replay at tick ${facts.longestStall.start}`, `/app/replay/${run.id}?t=${facts.longestStall.start}`);
    lines.push(`No task finished between ticks ${facts.longestStall.start} and ${facts.longestStall.end} ${ref}.`);
  }
  const pair = pairOf(run);
  if (pair && traces.pair) {
    const ref = cite(`Compare ${run.id} with ${pair.id}`, `/app/compare/${run.id}`);
    const p = pair.metrics;
    lines.push(`Same seed under ${plannerLabel[pair.planner].toLowerCase()}: ${p.tasks_completed} tasks completed, ${p.wait_ticks} wait ticks, ${p.robots_replanned} robots replanned ${ref}.`);
  }
  return { run, draft, mapping, lines, citations };
}

export function stubAnswer(briefing: Briefing): string {
  return `${briefing.lines.join("\n")}\nAll figures are simulated and come from the seeded run library. For settings outside the grid, run fleetsim_cli locally.`;
}

export const SYSTEM_PROMPT =
  "You are the FleetSim scenario copilot. You turn a plain-language warehouse scenario into the nearest seeded simulation run and explain its bottlenecks. Use only the numbered facts you are given. Keep every [n] citation marker next to the claim it supports. Do not invent numbers. Say the results are simulated. Answer in at most 6 short sentences.";
