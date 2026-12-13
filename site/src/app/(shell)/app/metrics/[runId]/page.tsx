import { LineChart, type Series } from "@/components/charts/LineChart";
import { SaveButton } from "@/components/library/SaveButton";
import { PageHeader } from "@/components/shell/PageHeader";
import { plannerLabel, runTitle, type Planner } from "@/lib/runs";
import { completedSeries, STEP, tickAxis, waitsSeries } from "@/lib/series";
import { requireViewer } from "@/server/auth/session";
import { markOpened } from "@/server/library";
import { pairFor, runOr404 } from "@/server/runs/page-data";

export async function generateMetadata({ params }: { params: Promise<{ runId: string }> }) {
  return { title: `Metrics ${(await params).runId}` };
}

const style = (planner: Planner) => ({ color: planner === "local" ? "var(--series-local)" : "var(--series-global)", dashed: planner === "global" });

export default async function MetricsPage({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const viewer = await requireViewer();
  const { run, trace } = await runOr404(runId);
  const pair = await pairFor(run);
  await markOpened(viewer.id, run.id);
  const both = [{ run, trace }, ...(pair ? [pair] : [])].sort((a, b) => (a.run.planner === "local" ? -1 : b.run.planner === "local" ? 1 : 0));
  const completed: Series[] = both.map((entry) => ({ name: plannerLabel[entry.run.planner], ...style(entry.run.planner), values: completedSeries(entry.trace) }));
  const waits: Series[] = both.map((entry) => ({ name: plannerLabel[entry.run.planner], ...style(entry.run.planner), values: waitsSeries(entry.trace) }));
  const title = runTitle(run);
  return (
    <>
      <PageHeader title={title} description={`Fleet metrics, sampled every ${STEP} ticks, with the matching ${pair ? plannerLabel[pair.run.planner].toLowerCase() : ""} run for reference.`} simulated actions={<SaveButton runId={run.id} kind="run" name={title} guest={viewer.guest} />} />
      <div className="grid gap-4 xl:grid-cols-2">
        <LineChart title="Tasks completed over time" xLabel="Tick" yLabel="tasks" xValues={tickAxis(trace)} series={completed} />
        <LineChart title="Robot waits in the last 10 ticks" xLabel="Tick" yLabel="waits" xValues={tickAxis(trace)} series={waits} />
      </div>
    </>
  );
}
