"use client";

import { plannerLabel, type Planner, type Trace } from "@/lib/runs";
import { GridCanvas } from "./GridCanvas";
import { Transport } from "./Transport";
import { usePlayback } from "./usePlayback";

export function CompareView({ left, right }: { left: { planner: Planner; id: string; trace: Trace }; right: { planner: Planner; id: string; trace: Trace } }) {
  const lastTick = Math.min(left.trace.frames.length, right.trace.frames.length) - 1;
  const playback = usePlayback(lastTick);
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        {[left, right].map((side) => {
          const frame = side.trace.frames[playback.tick]!;
          return (
            <figure key={side.id} className="grid gap-2">
              <figcaption className="flex justify-between text-sm">
                <span className="font-medium">{plannerLabel[side.planner]}</span>
                <span className="num text-text-2">{frame.completed} tasks done</span>
              </figcaption>
              <GridCanvas trace={side.trace} frame={frame} label={`${plannerLabel[side.planner]} replay`} ease={playback.playing ? 900 / (playback.speed * 4) : 160} />
            </figure>
          );
        })}
      </div>
      <Transport playback={playback} lastTick={lastTick} label="Shared tick" />
    </div>
  );
}
