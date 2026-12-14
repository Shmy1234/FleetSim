"use client";

import { useEffect, useRef, useState } from "react";
import { GridCanvas } from "@/components/replay/GridCanvas";
import type { Trace } from "@/lib/runs";

const STEP = 260;

export function HeroBoard({ trace, runId, label }: { trace: Trace; runId: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(true);
  const live = inView && visible && !still;
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setStill(media.matches);
    motion();
    media.addEventListener("change", motion);
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), { threshold: 0.2 });
    io.observe(element);
    const visibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      media.removeEventListener("change", motion);
      io.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % trace.frames.length), STEP);
    return () => window.clearInterval(timer);
  }, [live, trace.frames.length]);
  const frame = trace.frames[index]!;
  const broken = frame.robots.filter((robot) => robot.broken).length;
  const moving = frame.robots.filter((robot) => robot.mode !== "idle" && !robot.broken).length;
  return (
    <figure ref={ref} className="surface-glass relative rounded-xl border border-divider p-3 sm:p-4">
      <figcaption className="mb-3 flex items-center justify-between gap-3 text-xs">
        <span className="flex items-center gap-2 font-medium">
          <span className={`size-2 rounded-full ${live ? "animate-pulse bg-accent" : "bg-divider-strong"}`} aria-hidden="true" />
          Recorded run <span className="num text-text-2">{runId}</span>
        </span>
        <span className="num text-text-2">tick {frame.tick}</span>
      </figcaption>
      <GridCanvas trace={trace} frame={frame} label={label} ease={STEP * 0.9} className="bg-surface" />
      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
        {[
          ["Moving", moving],
          ["Broken", broken],
          ["Tasks done", frame.completed],
        ].map(([name, value]) => (
          <div key={name} className="rounded-md border border-divider bg-surface/70 px-2.5 py-2">
            <dt className="text-text-2">{name}</dt>
            <dd className="num mt-0.5 text-base font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
