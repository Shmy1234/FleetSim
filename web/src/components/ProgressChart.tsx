import type { Trace } from "../data";
import { palette } from "../palette";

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

export function ProgressChart({ trace, tick }: { trace: Trace; tick: number }) {
  const values = trace.frames.map((frame) => frame.completed);
  const maxValue = Math.max(...values, 1);
  const last = Math.max(values.length - 1, 1);
  const innerWidth = WIDTH - PAD.left - PAD.right;
  const xAt = (at: number) => PAD.left + (Math.min(at, last) / last) * innerWidth;
  return (
    <figure className="panel" style={{ margin: 0 }}>
      <h2>Task completion / simulated</h2>
      <svg
        className="chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Simulated tasks completed rises to ${values[values.length - 1] ?? 0} by tick ${last}`}
      >
        <line
          x1={PAD.left}
          x2={WIDTH - PAD.right}
          y1={HEIGHT - PAD.bottom}
          y2={HEIGHT - PAD.bottom}
          stroke={palette.axis}
        />
        <line
          x1={PAD.left}
          x2={PAD.left}
          y1={PAD.top}
          y2={HEIGHT - PAD.bottom}
          stroke={palette.axis}
        />
        {trace.failures.map((failure, index) => (
          <line
            key={index}
            x1={xAt(failure.start)}
            x2={xAt(failure.start)}
            y1={PAD.top}
            y2={HEIGHT - PAD.bottom}
            stroke={palette.slowed}
            strokeOpacity={0.35}
            strokeDasharray="3 3"
          />
        ))}
        <path d={chartPath(values, maxValue)} fill="none" stroke={palette.accent} strokeWidth={2} />
        <line
          x1={xAt(tick)}
          x2={xAt(tick)}
          y1={PAD.top}
          y2={HEIGHT - PAD.bottom}
          stroke={palette.muted}
        />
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
        Simulated. Dashed amber lines mark failure starts; the grey line is the current tick.
      </figcaption>
    </figure>
  );
}
