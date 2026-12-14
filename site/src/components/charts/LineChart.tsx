"use client";

import { useId, useState, type PointerEvent } from "react";

export type Series = { name: string; color: string; dashed?: boolean; values: number[] };

const W = 640;
const H = 240;
const PAD = { top: 16, right: 96, bottom: 28, left: 44 };

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

export function LineChart({ title, series, xLabel, yLabel, xValues }: { title: string; series: Series[]; xLabel: string; yLabel: string; xValues?: (string | number)[] }) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const length = Math.max(...series.map((s) => s.values.length));
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (index: number) => PAD.left + (length <= 1 ? 0 : (index / (length - 1)) * innerW);
  const y = (value: number) => PAD.top + innerH - (value / max) * innerH;
  const xs = xValues ?? Array.from({ length }, (_, index) => index);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f * 100) / 100);
  const xTicks = [0, Math.floor((length - 1) / 2), length - 1].filter((v, i, a) => a.indexOf(v) === i);
  const move = (event: PointerEvent<SVGRectElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - bounds.left) / bounds.width;
    setHover(Math.min(length - 1, Math.max(0, Math.round(ratio * (length - 1)))));
  };
  return (
    <figure data-reveal className="rounded-md border border-divider bg-surface p-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium" id={`${id}-t`}>
          {title}
        </span>
        <span className="flex flex-wrap gap-3 text-sm text-text-2">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <svg width="18" height="8" aria-hidden="true">
                <line x1="0" y1="4" x2="18" y2="4" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? "4 3" : undefined} />
              </svg>
              {s.name}
            </span>
          ))}
        </span>
      </figcaption>
      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-labelledby={`${id}-t`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--divider)" />
              <text x={PAD.left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" className="num fill-[var(--text-2)] text-[11px]">
                {t}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} x={x(t)} y={H - 8} textAnchor="middle" className="num fill-[var(--text-2)] text-[11px]">
              {xs[t]}
            </text>
          ))}
          <text x={W - PAD.right} y={H - 8} textAnchor="end" className="fill-[var(--text-2)] text-[11px]" dx={88}>
            {xLabel}
          </text>
          {series.map((s) => {
            const last = s.values.length - 1;
            return (
              <g key={s.name} className="chart-series">
                <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeDasharray={s.dashed ? "6 4" : undefined} points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
                <text x={x(last) + 6} y={y(s.values[last] ?? 0)} dominantBaseline="middle" className="fill-[var(--text)] text-[11px]">
                  {s.name.split(" ")[0]}
                </text>
              </g>
            );
          })}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--divider-strong)" />
              {series.map((s) => (
                <circle key={s.name} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r="4" fill={s.color} stroke="var(--surface)" strokeWidth="2" />
              ))}
            </g>
          )}
          <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH} fill="transparent" onPointerMove={move} onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 rounded-md border border-divider bg-surface px-3 py-2 text-sm shadow-sm" style={{ left: `${Math.min(70, (x(hover) / W) * 100)}%` }}>
            <div className="text-text-2">
              {xLabel} <span className="num">{xs[hover]}</span>
            </div>
            {series.map((s) => (
              <div key={s.name} className="flex justify-between gap-4">
                <span>{s.name}</span>
                <span className="num font-medium">{s.values[hover]}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="min-h-6 cursor-pointer text-text-2">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="py-1 pr-4 font-medium">{xLabel}</th>
                {series.map((s) => (
                  <th key={s.name} className="py-1 pr-4 font-medium">
                    {s.name} ({yLabel})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="num">
              {xs.map((value, index) =>
                length > 40 && index % Math.ceil(length / 40) !== 0 && index !== length - 1 ? null : (
                  <tr key={index} className="border-t border-divider">
                    <td className="py-1 pr-4">{value}</td>
                    {series.map((s) => (
                      <td key={s.name} className="py-1 pr-4">
                        {s.values[index]}
                      </td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
