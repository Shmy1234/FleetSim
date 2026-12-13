import { RunTable } from "@/components/replay/RunTable";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Warehouse replay" };

export default function ReplayIndex() {
  return (
    <>
      <PageHeader title="Warehouse replay" description="Pick a run to step through it tick by tick: robots, goals, blocked aisles and breakdowns as the engine recorded them." simulated />
      <RunTable feature="replay" />
    </>
  );
}
