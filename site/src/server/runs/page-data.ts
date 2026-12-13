import { notFound } from "next/navigation";
import { findRun, pairOf, type RunSummary, type Trace } from "@/lib/runs";
import { loadTrace } from "./catalog";

export async function runOr404(runId: string): Promise<{ run: RunSummary; trace: Trace }> {
  const run = findRun(runId);
  if (!run) notFound();
  const trace = await loadTrace(run.id);
  if (!trace) notFound();
  return { run, trace };
}

export async function pairFor(run: RunSummary, withId?: string): Promise<{ run: RunSummary; trace: Trace } | null> {
  const other = (withId ? findRun(withId) : undefined) ?? pairOf(run);
  if (!other || other.id === run.id) return null;
  const trace = await loadTrace(other.id);
  return trace ? { run: other, trace } : null;
}
