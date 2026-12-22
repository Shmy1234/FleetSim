import type { Bench } from "../data";
import { formatNumber, pairedDifference, summarizeByPlanner, type BenchMetric } from "../stats";

const ROWS: { metric: BenchMetric; label: string; kind: "simulated" | "measured" }[] = [
  { metric: "tasksCompleted", label: "Tasks completed", kind: "simulated" },
  { metric: "robotsReplanned", label: "Robots replanned", kind: "simulated" },
  { metric: "searchExpansions", label: "Search expansions", kind: "simulated" },
  { metric: "waitTicks", label: "Robot wait ticks", kind: "simulated" },
  { metric: "deadlocks", label: "Deadlocks detected", kind: "simulated" },
  { metric: "collisions", label: "Collisions", kind: "simulated" },
  { metric: "wallMs", label: "Wall time per run (ms)", kind: "measured" },
];

const PLANNERS = [
  { id: "local", label: "Local repair" },
  { id: "global", label: "Global replan" },
];

function cellText(mean: number | undefined, std: number | undefined): string {
  if (mean === undefined || std === undefined) {
    return "–";
  }
  return `${formatNumber(mean)} ± ${formatNumber(std)}`;
}

export function BenchmarkPanel({
  bench,
  loading = false,
}: {
  bench: Bench | null;
  loading?: boolean;
}) {
  if (bench === null || bench.runs.length === 0) {
    return (
      <section className="panel benchmark-panel" aria-labelledby="bench-title">
        <div className="panel-heading">
          <h2 id="bench-title">Planner comparison</h2>
          <span className="chip">{loading ? "Loading" : "Pending native run"}</span>
        </div>
        <p className="caption">
          {loading ? (
            "Loading paired benchmark runs..."
          ) : (
            <>
              No benchmark results yet. Run <code>node tools/demo.mjs</code> to generate paired
              native runs.
            </>
          )}
        </p>
      </section>
    );
  }
  return (
    <section className="panel benchmark-panel" aria-labelledby="bench-title">
      <div className="panel-heading">
        <h2 id="bench-title">Planner comparison: local repair vs global replanning</h2>
        <span className="chip">{bench.seeds} paired seeds</span>
      </div>
      <p className="caption">
        Recorded benchmark without injected closures. {bench.robots} robots · {bench.ticks} ticks ·{" "}
        {bench.failures} seeded failures per run. Mean ± sample standard deviation; difference is
        local minus global on the same seed.
      </p>
      <div
        className="table-scroll"
        role="region"
        aria-label="Planner comparison table"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End")
            event.stopPropagation();
        }}
      >
        <table className="comparison-table">
          <caption className="visually-hidden">
            Paired planner comparison across {bench.seeds} seeds for local repair and global
            replanning
          </caption>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">Label</th>
              {PLANNERS.map((planner) => (
                <th key={planner.id} scope="col">
                  {planner.label}
                </th>
              ))}
              <th scope="col">Paired difference</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const summary = summarizeByPlanner(bench.runs, row.metric);
              const difference = pairedDifference(bench.runs, row.metric, "local", "global");
              return (
                <tr key={row.metric}>
                  <th scope="row">{row.label}</th>
                  <td>
                    <span className={`chip ${row.kind}`}>{row.kind}</span>
                  </td>
                  {PLANNERS.map((planner) => {
                    const value = summary.get(planner.id);
                    return <td key={planner.id}>{cellText(value?.mean, value?.std)}</td>;
                  })}
                  <td>{difference.n > 0 ? cellText(difference.mean, difference.std) : "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
