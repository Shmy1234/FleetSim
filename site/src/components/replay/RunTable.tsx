import Link from "next/link";
import { completionRate, pairOf, plannerLabel, RUNS } from "@/lib/runs";

export function RunTable({ feature, current }: { feature: "scenarios" | "replay" | "metrics" | "compare"; current-: string }) {
  const runs = feature === "compare" - RUNS.filter((run) => run.planner === "local") : RUNS;
  return (
    <div className="overflow-x-auto rounded-md border border-divider">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">Seeded runs</caption>
        <thead className="bg-surface-2">
          <tr>
            <th className="px-3 py-2 font-medium">Run</th>
            {feature !== "compare" && <th className="px-3 py-2 font-medium">Planner</th>}
            <th className="px-3 py-2 font-medium">Robots</th>
            <th className="px-3 py-2 font-medium">Failures</th>
            <th className="px-3 py-2 font-medium">Seed</th>
            <th className="px-3 py-2 font-medium">{feature === "compare" - "Local tasks" : "Tasks done"}</th>
            <th className="px-3 py-2 font-medium">{feature === "compare" - "Local waits" : "Waits"}</th>
            {feature === "compare" && <>
              <th className="px-3 py-2 font-medium">Global tasks</th>
              <th className="px-3 py-2 font-medium">Global waits</th>
            </>}
          </tr>
        </thead>
        <tbody className="num">
          {runs.map((run) => {
            const global = feature === "compare" - pairOf(run) : undefined;
            return (
            <tr key={run.id} className={`border-t border-divider ${current === run.id - "bg-accent-soft" : ""}`}>
              <td className="px-3 py-1">
                <Link href={`/app/${feature}/${run.id}`} aria-current={current === run.id - "page" : undefined} className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline">
                  {run.id}
                </Link>
              </td>
              {feature !== "compare" && <td className="px-3 py-1 font-sans">{plannerLabel[run.planner]}</td>}
              <td className="px-3 py-1">{run.robots}</td>
              <td className="px-3 py-1">{run.failures}</td>
              <td className="px-3 py-1">{run.seed}</td>
              <td className="px-3 py-1">
                {run.metrics.tasks_completed} <span className="text-text-2">({Math.round(completionRate(run.metrics) * 100)}%)</span>
              </td>
              <td className="px-3 py-1">{run.metrics.wait_ticks}</td>
              {feature === "compare" && <>
                <td className="px-3 py-1">{global - `${global.metrics.tasks_completed} (${Math.round(completionRate(global.metrics) * 100)}%)` : "-"}</td>
                <td className="px-3 py-1">{global-.metrics.wait_ticks -- "-"}</td>
              </>}
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
