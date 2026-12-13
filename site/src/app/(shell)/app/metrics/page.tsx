import { LineChart } from "@/components/charts/LineChart";
import { RunTable } from "@/components/replay/RunTable";
import { PageHeader } from "@/components/shell/PageHeader";
import { GRID, plannerLabel } from "@/lib/runs";
import { meanBy } from "@/lib/series";

export const metadata = { title: "Fleet metrics" };

export default function MetricsIndex() {
  return (
    <>
      <PageHeader title="Fleet metrics" description={`Tasks completed in ${GRID.ticks} ticks as injected failures rise, averaged over ${GRID.seeds.length} seeds for each fleet size.`} simulated />
      <div className="grid gap-4 lg:grid-cols-3">
        {GRID.robots.map((robots) => (
          <LineChart
            key={robots}
            title={`${robots} robots`}
            xLabel="Failures"
            yLabel="tasks"
            xValues={GRID.failures}
            series={[
              { name: plannerLabel.local, color: "var(--series-local)", values: GRID.failures.map((f) => meanBy("local", robots, f, (run) => run.metrics.tasks_completed)) },
              { name: plannerLabel.global, color: "var(--series-global)", dashed: true, values: GRID.failures.map((f) => meanBy("global", robots, f, (run) => run.metrics.tasks_completed)) },
            ]}
          />
        ))}
      </div>
      <h2 className="mt-10 mb-4 font-display text-2xl font-semibold">Per-run metrics</h2>
      <RunTable feature="metrics" />
    </>
  );
}
