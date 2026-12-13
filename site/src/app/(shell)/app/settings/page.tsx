import { desc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/shell/PageHeader";
import { ThemePicker } from "@/components/ui/ThemePicker";
import { usageToday, usageTotals } from "@/server/ai/usage";
import { requireViewer } from "@/server/auth/session";
import { getDb, schema } from "@/server/db";

export const metadata = { title: "Settings" };

const providerName: Record<string, string> = { credential: "Email and password", github: "GitHub", google: "Google" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-divider py-6 md:grid-cols-[14rem_1fr]">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <div className="text-sm">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const db = getDb();
  const [accounts, usage, resets, totals] = await Promise.all([
    db.select({ providerId: schema.account.providerId }).from(schema.account).where(eq(schema.account.userId, viewer.id)),
    usageToday(viewer),
    viewer.admin ? db.select().from(schema.guestResets).orderBy(desc(schema.guestResets.at)).limit(10) : Promise.resolve([]),
    viewer.admin ? usageTotals() : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHeader title="Settings" />
      <div className="max-w-4xl">
        <Section title="Profile">
          <p className="font-medium">{viewer.guest ? "Guest" : viewer.name}</p>
          <p className="text-text-2">{viewer.guest ? "Shared demo workspace" : viewer.email}</p>
        </Section>
        <Section title="Linked accounts">
          {accounts.length === 0 ? (
            <p className="text-text-2">No sign-in methods yet.</p>
          ) : (
            <ul className="grid gap-1">
              {accounts.map((account) => (
                <li key={account.providerId}>{providerName[account.providerId] ?? account.providerId}</li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Theme">
          <ThemePicker />
        </Section>
        <Section title="AI usage">
          <p>
            <span className="num font-semibold">{Math.max(0, usage.limit - usage.used)}</span> of <span className="num">{usage.limit}</span> questions left today. The count resets at midnight UTC.
          </p>
        </Section>
        {viewer.admin && (
          <Section title="Admin">
            <h3 className="font-medium">Recent guest resets</h3>
            {resets.length === 0 ? (
              <p className="text-text-2">No resets recorded yet.</p>
            ) : (
              <ul className="num mt-1 grid gap-1">
                {resets.map((reset) => (
                  <li key={reset.id}>
                    {reset.at.toISOString().replace("T", " ").slice(0, 16)} UTC, {reset.source}
                  </li>
                ))}
              </ul>
            )}
            <h3 className="mt-4 font-medium">AI questions today</h3>
            {totals.length === 0 ? (
              <p className="text-text-2">No questions asked today.</p>
            ) : (
              <ul className="num mt-1 grid gap-1">
                {totals.map((row) => (
                  <li key={row.subject}>
                    {row.subject}: {row.count}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
      </div>
    </>
  );
}
