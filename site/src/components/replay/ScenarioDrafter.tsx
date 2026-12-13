"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { ButtonLink, Nudge } from "@/components/ui/Button";
import { runTitle } from "@/lib/runs";
import { describeDraft, mapToRun, parseScenario } from "@/lib/scenario";

export function ScenarioDrafter() {
  const [text, setText] = useState("Twelve robots and heavy failures with global replanning");
  const draft = parseScenario(text);
  const mapping = mapToRun(draft);
  return (
    <section className="rounded-md border border-divider bg-surface p-5">
      <h2 className="font-display text-2xl font-semibold">Draft a scenario in plain words</h2>
      <label className="mt-4 block text-sm font-medium">
        Describe the fleet
        <input value={text} onChange={(event) => setText(event.target.value)} maxLength={200} className="mt-1 block h-11 w-full rounded-md border border-divider-strong bg-bg px-3" />
      </label>
      <div className="mt-4 grid gap-2 text-sm" aria-live="polite">
        <p>{describeDraft(draft, mapping)}</p>
        <p className="text-text-2">
          Nearest seeded run: <span className="font-medium text-text">{runTitle(mapping.run)}</span>
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href={`/app/scenarios/${mapping.run.id}`} variant="primary">
          Open this scenario
          <Nudge>
            <ArrowRight size={16} aria-hidden="true" />
          </Nudge>
        </ButtonLink>
        {draft.compare && <ButtonLink href={`/app/compare/${mapping.run.planner === "local" ? mapping.run.id : mapping.run.id.replace("global", "local")}`}>Compare planners</ButtonLink>}
      </div>
    </section>
  );
}
