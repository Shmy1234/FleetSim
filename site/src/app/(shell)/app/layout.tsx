import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { RUNS, runTitle } from "@/lib/runs";
import { usageToday } from "@/server/ai/usage";
import { requireViewer } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function ShellLayout({ children }: { children: ReactNode }) {
  const viewer = await requireViewer();
  const usage = await usageToday(viewer);
  return (
    <AppShell viewer={{ name: viewer.name, guest: viewer.guest }} usage={usage} runs={RUNS.map((run) => ({ id: run.id, title: runTitle(run) }))} turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || null}>
      {children}
    </AppShell>
  );
}
