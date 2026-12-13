import { Chat } from "@/components/ai/Chat";
import { PageHeader } from "@/components/shell/PageHeader";
import { requireViewer } from "@/server/auth/session";

export const metadata = { title: "Ask AI" };

export default async function AskPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const [viewer, { run }] = await Promise.all([requireViewer(), searchParams]);
  return (
    <>
      <PageHeader title="Ask the copilot" description="It drafts a scenario from your words, maps it to the nearest seeded run and explains where the fleet got stuck. Press Ctrl J anywhere to open it beside a replay." />
      <div className="max-w-3xl">
        <Chat runId={run ?? null} turnstileSiteKey={viewer.guest ? process.env.TURNSTILE_SITE_KEY || null : null} />
      </div>
    </>
  );
}
