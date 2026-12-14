import { RunResults } from "@/components/replay/RunResults";
import { CountUp } from "@/components/motion/CountUp";
import type { CSSProperties } from "react";
import { ArrowRight, Boxes, GitCompare, Play } from "lucide-react";
import Link from "next/link";
import { ButtonLink, Nudge } from "@/components/ui/Button";
import { PageHeader } from "@/components/shell/PageHeader";
import { RUNS } from "@/lib/runs";
import { usageToday } from "@/server/ai/usage";
import { requireViewer } from "@/server/auth/session";
import { listFolders, listItems, recentItems } from "@/server/library";

export const metadata = { title: "Dashboard" };

const kindIcon = { run: Play, scenario: Boxes, comparison: GitCompare } as const;

function hrefFor(item: { kind: "run" | "scenario" | "comparison"; runId: string }) {
  return item.kind === "scenario" ? `/app/scenarios/${item.runId}` : item.kind === "comparison" ? `/app/compare/${item.runId}` : `/app/replay/${item.runId}`;
}

export default async function Dashboard() {
  const viewer = await requireViewer();
  const [recent, folders, items, usage] = await Promise.all([recentItems(viewer.id), listFolders(viewer.id), listItems(viewer.id), usageToday(viewer)]);
  const ticks = RUNS.reduce((sum, run) => sum + run.ticks, 0);
  const stats: [string, number][] = [
    ["Seeded runs", RUNS.length],
    ["Simulated ticks", ticks],
    ["Saved items", items.length],
    ["Folders", folders.length],
    ["AI questions left", Math.max(0, usage.limit - usage.used)],
  ];
  return (
    <>
      <PageHeader title={viewer.guest ? "Welcome to the demo" : `Welcome back, ${viewer.name.split(" ")[0]}`} description="Start from a sample, replay a run tick by tick, or describe a scenario and let the copilot find it." />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([name, value], index) => (
          <div key={name} data-reveal style={{ "--i": index } as CSSProperties} className="lift rounded-md border border-divider bg-surface p-4">
            <dt className="text-sm text-text-2">{name}</dt>
            <dd className="mt-1 text-2xl font-semibold">
              <CountUp value={value} />
            </dd>
          </div>
        ))}
      </dl>
      <RunResults />
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-semibold">Recent</h2>
            <Link href="/app/library?view=recent" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
              See all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="rounded-md border border-dashed border-divider-strong p-6 text-sm text-text-2">Nothing saved yet. Save a run from any replay to see it here.</p>
          ) : (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
              {recent.map((item, index) => {
                const Icon = kindIcon[item.kind];
                return (
                  <li key={item.id} data-reveal style={{ "--i": index } as CSSProperties}>
                    <Link href={hrefFor(item)} className="lift flex min-h-12 items-center gap-3 rounded-md border border-divider bg-surface px-4 py-2 hover:bg-surface-2">
                      <Icon size={18} aria-hidden="true" className="text-text-2" />
                      <span className="flex-1 truncate font-medium">{item.name}</span>
                      <span className="num text-xs text-text-2">{item.runId}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section data-reveal style={{ "--i": 2 } as CSSProperties} className="surface-glass rounded-md border border-divider p-5">
          <h2 className="font-display text-2xl font-semibold">Quick start</h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">
            <li>Open the blocked-aisle replay and press play.</li>
            <li>Jump to a failure from the schedule on the right.</li>
            <li>Compare the same seed with global replanning.</li>
            <li>Press Ctrl J and ask why the fleet stalled.</li>
          </ol>
          <ButtonLink href="/app/replay/local-r8-f10-s1" variant="primary" className="mt-5 w-full">
            Open the blocked-aisle replay
            <Nudge>
              <ArrowRight size={16} aria-hidden="true" />
            </Nudge>
          </ButtonLink>
        </section>
      </div>
    </>
  );
}
