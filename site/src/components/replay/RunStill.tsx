import type { Frame, Trace } from "@/lib/runs";

const MODE_FILL = { to_pickup: "var(--mode-pickup)", to_dropoff: "var(--mode-dropoff)", returning: "var(--mode-return)", idle: "var(--mode-idle)" } as const;

export function RunStill({ trace, tick, label, className = "" }: { trace: Trace; tick: number; label: string; className?: string }) {
  const frame: Frame = trace.frames[Math.min(Math.max(tick, 0), trace.frames.length - 1)]!;
  const c = 10;
  return (
    <svg viewBox={`0 0 ${trace.width * c} ${trace.height * c}`} className={className} role="img" aria-label={label}>
      <rect width={trace.width * c} height={trace.height * c} fill="var(--floor)" />
      {trace.walls.map(([x, y]) => (
        <rect key={`w${x},${y}`} x={x * c + 0.5} y={y * c + 0.5} width={c - 1} height={c - 1} fill="var(--shelf)" />
      ))}
      {frame.blocked.map(([x, y]) => (
        <rect key={`b${x},${y}`} x={x * c + 1} y={y * c + 1} width={c - 2} height={c - 2} fill="var(--blocked-fill)" stroke="var(--blocked)" strokeWidth={1} />
      ))}
      {frame.robots.map((robot, index) => (
        <rect key={index} x={robot.position[0] * c + 2} y={robot.position[1] * c + 2} width={c - 4} height={c - 4} rx={1.2} fill={robot.broken ? "var(--broken)" : MODE_FILL[robot.mode]} />
      ))}
    </svg>
  );
}
