import { CountUp } from "@/components/motion/CountUp";
import { RUNS } from "@/lib/runs";

export function RunResults() {
  const total = (key: "tasks_completed" | "failures_applied" | "vertex_collisions" | "edge_collisions" | "deadlocks") =>
    RUNS.reduce((sum, run) => sum + run.metrics[key], 0);
  return (
    <section aria-label="Simulation results" className="my-6 grid gap-2 text-sm text-text-2">
      <p>Across {RUNS.length} simulated runs, the fleet completed <strong className="text-text">
          <CountUp value={total("tasks_completed")} /> tasks
        </strong> with {total("failures_applied")} injected failures, {total("vertex_collisions") + total("edge_collisions")} collisions and {total("deadlocks")} deadlocks.</p>
      <p>These recordings use the original planner. In its separate five-seed benchmark with eight robots and ten failures, local repair averaged 266 wait ticks per run versus 303.4 for global replanning.</p>
      <p>After the planner was revised, the same benchmark reversed: local repair averaged 319.2 wait ticks versus 312.4 for global replanning.</p>
    </section>
  );
}
