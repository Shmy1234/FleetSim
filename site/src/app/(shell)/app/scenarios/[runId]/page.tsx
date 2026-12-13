import Link from "next/link";
import { SaveButton } from "@/components/library/SaveButton";
import { RunStill } from "@/components/replay/RunStill";
import { PageHeader } from "@/components/shell/PageHeader";
import { analyzeBottlenecks } from "@/lib/bottlenecks";
import { completionRate, plannerLabel, runTitle } from "@/lib/runs";
import { requireViewer } from "@/server/auth/session";
import { markOpened } from "@/server/library";
import { runOr404 } from "@/server/runs/page-data";

export async function generateMetadata({ params }: { params: Promise<{ runId: string }> }) {
  return { title: `Scenario ${(await params).runId}` };
}

export default async function ScenarioPage({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const viewer = await requireViewer();
  const { run, trace } = await runOr404(runId);
  await markOpened(viewer.id, run.id);
  const b = analyzeBottlenecks(trace);
  const m = run.metrics;
  const stats: [string, string | number][] = [
    ["Planner", plannerLabel[run.planner]],
    ["Tasks completed", `${m.tasks_completed} of ${m.tasks_generated} (${Math.round(completionRate(m) * 100)}%)`],
    ["Failures applied", m.failures_applied],
    ["Robots replanned", m.robots_replanned],
    ["Wait ticks", m.wait_ticks],
    ["Deadlocks", m.deadlocks],
    ["Collisions", m.vertex_collisions + m.edge_collisions],
    ["Search expansions", m.search_expansions.toLocaleString("en-US")],
  ];
  return (
    <>
      <PageHeader title={runTitle(run)} description={<span className="num">{run.command}</span>} simulated actions={<SaveButton runId={run.id} kind="scenario" name={runTitle(run)} guest={viewer.guest} />} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <RunStill trace={trace} tick={b.peak?.start ?? 0} label={`Warehouse at tick ${b.peak?.start ?? 0}`} className="w-full rounded-md border border-divider" />
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href={`/app/replay/${run.id}${b.peak ? `?t=${b.peak.start}` : ""}`} className="inline-flex min-h-11 items-center rounded-md border border-divider-strong bg-surface px-4 font-medium hover:bg-surface-2">
              Watch the replay
            </Link>
            <Link href={`/app/metrics/${run.id}`} className="inline-flex min-h-11 items-center rounded-md border border-divider-strong bg-surface px-4 font-medium hover:bg-surface-2">
              Fleet metrics
            </Link>
            <Link href={`/app/compare/${run.planner === "local" ? run.id : run.id.replace("global", "local")}`} className="inline-flex min-h-11 items-center rounded-md border border-divider-strong bg-surface px-4 font-medium hover:bg-surface-2">
              Compare planners
            </Link>
          </div>
        </div>
        <div className="grid content-start gap-6">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {stats.map(([name, value]) => (
              <div key={name} className="rounded-md border border-divider bg-surface p-3">
                <dt className="text-text-2">{name}</dt>
                <dd className="num mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <section>
            <h2 className="font-display text-2xl font-semibold">Bottlenecks</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              <li>
                Robots waited <span className="num font-semibold">{b.totalWaits}</span> robot-ticks in total.
              </li>
              {b.peak && (
                <li>
                  The worst 20-tick window ran from tick <span className="num">{b.peak.start}</span> to <span className="num">{b.peak.end}</span> with <span className="num">{b.peak.waits}</span> waits{b.failuresInPeak.length ? `, overlapping ${b.failuresInPeak.length} injected failure${b.failuresInPeak.length > 1 ? "s" : ""}` : ""}.
                </li>
              )}
              {b.hotCells.map((hot) => (
                <li key={hot.cell.join(",")}>
                  Cell <span className="num">({hot.cell[0]}, {hot.cell[1]})</span> held <span className="num">{hot.waits}</span> waits between ticks <span className="num">{hot.firstTick}</span> and <span className="num">{hot.lastTick}</span>.
                </li>
              ))}
              {b.longestStall && (
                <li>
                  Longest stretch with no completed task: ticks <span className="num">{b.longestStall.start}</span> to <span className="num">{b.longestStall.end}</span>.
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
