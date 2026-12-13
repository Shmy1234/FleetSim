import { notFound } from "next/navigation";
import { SaveButton } from "@/components/library/SaveButton";
import { CompareView } from "@/components/replay/CompareView";
import { PageHeader } from "@/components/shell/PageHeader";
import { plannerLabel, type Metrics } from "@/lib/runs";
import { requireViewer } from "@/server/auth/session";
import { markOpened } from "@/server/library";
import { pairFor, runOr404 } from "@/server/runs/page-data";

export async function generateMetadata({ params }: { params: Promise<{ runId: string }> }) {
  return { title: `Compare ${(await params).runId}` };
}

const ROWS: [string, (m: Metrics) => number, "higher" | "lower"][] = [
  ["Tasks completed", (m) => m.tasks_completed, "higher"],
  ["Wait ticks", (m) => m.wait_ticks, "lower"],
  ["Robots replanned", (m) => m.robots_replanned, "lower"],
  ["Deadlocks", (m) => m.deadlocks, "lower"],
  ["Collisions", (m) => m.vertex_collisions + m.edge_collisions, "lower"],
  ["Search expansions", (m) => m.search_expansions, "lower"],
];

export default async function ComparePage({ params, searchParams }: { params: Promise<{ runId: string }>; searchParams: Promise<{ with?: string }> }) {
  const [{ runId }, query] = await Promise.all([params, searchParams]);
  const viewer = await requireViewer();
  const base = await runOr404(runId);
  const other = await pairFor(base.run, query.with);
  if (!other) notFound();
  await markOpened(viewer.id, base.run.id);
  const [left, right] = base.run.planner === "local" ? [base, other] : [other, base];
  const name = `${left.run.id} vs ${right.run.id}`;
  return (
    <>
      <PageHeader title={`${left.run.robots} robots, ${left.run.failures} failures, seed ${left.run.seed}`} description={`${left.run.id} against ${right.run.id}, same failure schedule.`} simulated actions={<SaveButton runId={base.run.id} kind="comparison" name={name} guest={viewer.guest} />} />
      <CompareView left={{ planner: left.run.planner, id: left.run.id, trace: left.trace }} right={{ planner: right.run.planner, id: right.run.id, trace: right.trace }} />
      <div className="mt-8 overflow-x-auto rounded-md border border-divider">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Final metrics for both planners</caption>
          <thead className="bg-surface-2">
            <tr>
              <th className="px-3 py-2 font-medium">Metric</th>
              <th className="px-3 py-2 font-medium">{plannerLabel[left.run.planner]}</th>
              <th className="px-3 py-2 font-medium">{plannerLabel[right.run.planner]}</th>
              <th className="px-3 py-2 font-medium">Better</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, pick, better]) => {
              const a = pick(left.run.metrics);
              const b = pick(right.run.metrics);
              const winner = a === b ? "Tie" : (better === "higher" ? a > b : a < b) ? plannerLabel[left.run.planner] : plannerLabel[right.run.planner];
              return (
                <tr key={label} className="border-t border-divider">
                  <td className="px-3 py-2">{label}</td>
                  <td className="num px-3 py-2">{a.toLocaleString("en-US")}</td>
                  <td className="num px-3 py-2">{b.toLocaleString("en-US")}</td>
                  <td className="px-3 py-2">{winner}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
