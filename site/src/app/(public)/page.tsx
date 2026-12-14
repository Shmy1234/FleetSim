import { RunResults } from "@/components/replay/RunResults";
import { ArrowRight } from "lucide-react";
import { UseCases, type Slide } from "@/components/home/UseCases";
import { RunStill } from "@/components/replay/RunStill";
import { FogAisles } from "@/components/scenery/FogAisles";
import { ButtonLink, Nudge } from "@/components/ui/Button";
import { analyzeBottlenecks } from "@/lib/bottlenecks";
import { GRID, RUNS, runTitle } from "@/lib/runs";
import { TAGLINE } from "@/lib/site";
import { useCases } from "@/lib/usecases";
import { traceFromFile } from "@/server/runs/files";

export const dynamic = "force-static";

export default function Home() {
  const slides: Slide[] = useCases().map((useCase) => {
    const trace = traceFromFile(useCase.run.id);
    const tick = analyzeBottlenecks(trace).peak?.start ?? 0;
    return {
      id: useCase.id,
      title: useCase.title,
      outcome: useCase.outcome,
      meta: `${useCase.run.id} · tick ${tick} of ${useCase.run.ticks} · simulated`,
      href: `/demo?to=${encodeURIComponent(`/app/replay/${useCase.run.id}?t=${tick}`)}`,
      still: <RunStill trace={trace} tick={tick} label={`${runTitle(useCase.run)} at tick ${tick}`} className="block h-auto w-full" />,
    };
  });
  const robots = GRID.robots.join(", ").replace(/, (\d+)$/, " and $1");
  return (
    <main id="main">
      <section className="relative isolate overflow-hidden border-b border-divider">
        <FogAisles className="-z-10" />
        <div className="hero-scrim -z-10" aria-hidden="true" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center gap-6 px-6 py-20">
          <p className="font-display text-xl text-text-2">{TAGLINE}</p>
          <h1 className="max-w-3xl font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">Watch a warehouse fleet work around breakdowns, tick by tick.</h1>
          <p className="max-w-2xl text-lg text-text-2">
            The FleetSim C++ engine ran {RUNS.length} seeded scenarios with {robots} robots and up to {Math.max(...GRID.failures)} failures, comparing local repair with global replanning. Replay any of them, read the fleet metrics, or describe a scenario and the copilot opens the nearest run.
          </p>
          <RunResults />
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href="/demo" native variant="primary" className="h-12 px-5 text-base">
              Try the demo
              <Nudge>
                <ArrowRight size={18} aria-hidden="true" />
              </Nudge>
            </ButtonLink>
            <p className="text-sm text-text-2">Opens a shared, read-only demo workspace. No account needed.</p>
          </div>
        </div>
      </section>
      <UseCases slides={slides} />
    </main>
  );
}
