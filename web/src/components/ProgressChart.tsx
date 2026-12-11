import type { Trace } from "../data";
import { getPalette, type Theme } from "../palette";

const WIDTH = 640;
const HEIGHT = 160;
const PAD = { left: 36, right: 12, top: 12, bottom: 28 };

export function chartPath(values: readonly number[], maxValue: number): string {
  const innerWidth = WIDTH - PAD.left - PAD.right;
  const innerHeight = HEIGHT - PAD.top - PAD.bottom;
  const last = Math.max(values.length - 1, 1);
  const top = Math.max(maxValue, 1);
  return values
    .map((value, index) => {
      const x = PAD.left + (index / last) * innerWidth;
      const y = PAD.top + innerHeight - (value / top) * innerHeight;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function ProgressChart({
  trace,
  tick,
  theme = "dark",
}: {
  trace: Trace;
  tick: number;
  theme?: Theme;
}) {
  const activePalette = getPalette(theme);
  const values = trace.frames.map((frame) => frame.completed);
  const maxValue = Math.max(...values, 1);
  const last = Math.max(values.length - 1, 1);
  const innerWidth = WIDTH - PAD.left - PAD.right;
  const innerHeight = HEIGHT - PAD.top - PAD.bottom;
  const xAt = (at: number) => PAD.left + (Math.min(Math.max(at, 0), last) / last) * innerWidth;
  const currentValue = values[Math.min(Math.max(tick, 0), values.length - 1)] ?? 0;
  const currentY = PAD.top + innerHeight - (currentValue / Math.max(maxValue, 1)) * innerHeight;

  return (
    <figure className="panel chart-panel">
      <div className="panel-heading">
        <h2>Task completion</h2>
        <span className="chip simulated">Simulated</span>
      </div>
      <svg
        className="chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Simulated tasks completed rises to ${values[values.length - 1] ?? 0} by tick ${last}; ${currentValue} completed at tick ${tick}`}
      >
        <line
          x1={PAD.left}
          x2={WIDTH - PAD.right}
          y1={HEIGHT - PAD.bottom}
          y2={HEIGHT - PAD.bottom}
          stroke={activePalette.axis}
        />
        <line
          x1={PAD.left}
          x2={PAD.left}
          y1={PAD.top}
          y2={HEIGHT - PAD.bottom}
          stroke={activePalette.axis}
        />
        {trace.failures.map((failure, index) => {
          const active = tick >= failure.start && tick < failure.start + failure.duration;
          const startX = xAt(failure.start);
          const endX = xAt(failure.start + failure.duration);
          return (
            <g key={index}>
              {active && endX > startX && (
                <rect
                  x={startX}
                  y={PAD.top}
                  width={Math.max(endX - startX, 2)}
                  height={innerHeight}
                  fill={activePalette.slowed}
                  fillOpacity={0.14}
                />
              )}
              <line
                x1={startX}
                x2={startX}
                y1={PAD.top}
                y2={HEIGHT - PAD.bottom}
                stroke={failure.kind === "slowed" ? activePalette.slowed : activePalette.broken}
                strokeOpacity={active ? 0.85 : 0.4}
                strokeDasharray="3 3"
              />
            </g>
          );
        })}
        <path
          d={chartPath(values, maxValue)}
          fill="none"
          stroke={activePalette.accent}
          strokeWidth={2}
        />
        <line
          x1={xAt(tick)}
          x2={xAt(tick)}
          y1={PAD.top}
          y2={HEIGHT - PAD.bottom}
          stroke={activePalette.muted}
          strokeWidth={1.5}
        />
        <circle cx={xAt(tick)} cy={currentY} r={3.5} fill={activePalette.accent} />
        <text x={PAD.left - 6} y={PAD.top + 4} textAnchor="end">
          {maxValue}
        </text>
        <text x={PAD.left - 6} y={HEIGHT - PAD.bottom} textAnchor="end">
          0
        </text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 8} textAnchor="end">
          tick {last}
        </text>
        <text x={PAD.left} y={HEIGHT - 8}>
          tick 0
        </text>
      </svg>
      <figcaption className="caption">
        Simulated. Tick {tick}: {currentValue} completed. Dashed vertical lines mark scheduled
        failure starts; the solid marker tracks the current tick.
      </figcaption>
    </figure>
  );
}
