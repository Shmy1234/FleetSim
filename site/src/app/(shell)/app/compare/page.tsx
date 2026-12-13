import { RunTable } from "@/components/replay/RunTable";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Compare" };

export default function CompareIndex() {
  return (
    <>
      <PageHeader title="Compare" description="Each row pairs local repair with global replanning on the same seed, fleet size and failure schedule. Pick one to play both side by side." simulated />
      <RunTable feature="compare" />
    </>
  );
}
