import { ScenarioDrafter } from "@/components/replay/ScenarioDrafter";
import { RunTable } from "@/components/replay/RunTable";
import { PageHeader } from "@/components/shell/PageHeader";
import { GRID } from "@/lib/runs";

export const metadata = { title: "Scenarios" };

export default function ScenariosPage() {
  return (
    <>
      <PageHeader title="Scenarios" description={`Every scenario is a real engine run: ${GRID.robots.join(", ")} robots, ${GRID.failures.join(", ")} injected failures, ${GRID.seeds.length} seeds and both planners, ${GRID.ticks} ticks each.`} simulated />
      <div className="grid gap-8">
        <ScenarioDrafter />
        <RunTable feature="scenarios" />
      </div>
    </>
  );
}
