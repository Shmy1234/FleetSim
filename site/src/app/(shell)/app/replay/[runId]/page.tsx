import { SaveButton } from "@/components/library/SaveButton";
import { ReplayPlayer } from "@/components/replay/ReplayPlayer";
import { PageHeader } from "@/components/shell/PageHeader";
import { runTitle } from "@/lib/runs";
import { requireViewer } from "@/server/auth/session";
import { markOpened } from "@/server/library";
import { runOr404 } from "@/server/runs/page-data";

export async function generateMetadata({ params }: { params: Promise<{ runId: string }> }) {
  return { title: `Replay ${(await params).runId}` };
}

export default async function ReplayPage({ params, searchParams }: { params: Promise<{ runId: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ runId }, { t }] = await Promise.all([params, searchParams]);
  const viewer = await requireViewer();
  const { run, trace } = await runOr404(runId);
  await markOpened(viewer.id, run.id);
  const title = runTitle(run);
  return (
    <>
      <PageHeader title={title} description="Warehouse replay" simulated actions={<SaveButton runId={run.id} kind="run" name={title} guest={viewer.guest} />} />
      <ReplayPlayer trace={trace} label={`Replay of ${title}`} initialTick={Number.parseInt(t ?? "0", 10) || 0} />
    </>
  );
}
