"use client";

import { useState } from "react";
import { modeLabels, type FailureEvent, type Trace } from "@/lib/runs";
import { GridCanvas } from "./GridCanvas";
import { Transport } from "./Transport";
import { usePlayback } from "./usePlayback";

const failureLabel: Record<FailureEvent["kind"], string> = { breakdown: "Breakdown", blocked_aisle: "Blocked aisle", slowed: "Slowed robot" };

export function ReplayPlayer({ trace, label, initialTick = 0 }: { trace: Trace; label: string; initialTick?: number }) {
  const lastTick = trace.frames.length - 1;
  const playback = usePlayback(lastTick, initialTick);
  const [selected, setSelected] = useState<number | null>(null);
  const frame = trace.frames[playback.tick]!;
  const robot = selected === null ? null : frame.robots[selected];
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid gap-4">
        <GridCanvas trace={trace} frame={frame} selected={selected} onSelect={setSelected} label={label} ease={playback.playing ? 900 / (playback.speed * 4) : 160} />
        <Transport playback={playback} lastTick={lastTick} />
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            ["Tasks completed", frame.completed],
            ["Robots replanned", frame.replanned],
            ["Deadlocks", frame.deadlocks],
            ["Blocked cells", frame.blocked.length],
          ].map(([name, value]) => (
            <div key={name} className="lift rounded-md border border-divider bg-surface p-3">
              <dt className="text-text-2">{name}</dt>
              <dd className="num mt-1 text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <aside className="grid content-start gap-6">
        <section>
          <h2 className="font-display text-xl font-semibold">Robot</h2>
          {robot ? (
            <p className="mt-2 text-sm">
              Robot {selected} is {robot.broken ? "broken down" : modeLabels[robot.mode].toLowerCase()} at <span className="num">({robot.position[0]}, {robot.position[1]})</span>
              {robot.slowed ? ", running slowed" : ""}.
            </p>
          ) : (
            <p className="mt-2 text-sm text-text-2">Select a robot on the grid to trace its last 14 ticks.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Select robot">
            {frame.robots.map((_, index) => (
              <button key={index} type="button" aria-pressed={selected === index} onClick={() => setSelected(selected === index ? null : index)} className={`num min-h-11 min-w-11 rounded-md border text-sm ${selected === index ? "border-accent bg-accent-soft font-semibold" : "border-divider-strong bg-surface hover:bg-surface-2"}`}>
                {index}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold">Failure schedule</h2>
          {trace.failures.length === 0 ? (
            <p className="mt-2 text-sm text-text-2">No failures were injected in this run.</p>
          ) : (
            <ol className="mt-2 grid gap-1 text-sm">
              {trace.failures.map((failure, index) => {
                const active = playback.tick > failure.start && playback.tick <= failure.start + failure.duration;
                return (
                  <li key={index}>
                    <button type="button" onClick={() => playback.setTick(failure.start + 1)} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 text-left hover:bg-surface-2 ${active ? "bg-accent-soft font-medium" : ""}`}>
                      <span>
                        {failureLabel[failure.kind]}
                        {failure.kind === "blocked_aisle" ? "" : ` on robot ${failure.robot}`}
                      </span>
                      <span className="num text-text-2">
                        t{failure.start} for {failure.duration}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
        <section className="text-sm">
          <h2 className="font-display text-xl font-semibold">Legend</h2>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {[
              ["var(--mode-pickup)", "To pickup"],
              ["var(--mode-dropoff)", "To dropoff"],
              ["var(--mode-return)", "Returning"],
              ["var(--mode-idle)", "Idle"],
              ["var(--broken)", "Broken"],
              ["var(--blocked)", "Blocked cell"],
            ].map(([color, name]) => (
              <li key={name} className="flex items-center gap-2">
                <span className="size-3 rounded-sm" style={{ background: color }} aria-hidden="true" />
                {name}
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
