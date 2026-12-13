import type { ReactNode } from "react";

export function Prose({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="font-display text-4xl font-semibold">{title}</h1>
      <p className="mt-3 text-lg text-text-2">{lead}</p>
      <div className="mt-10 space-y-6 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_code]:num [&_code]:text-sm">{children}</div>
    </main>
  );
}
