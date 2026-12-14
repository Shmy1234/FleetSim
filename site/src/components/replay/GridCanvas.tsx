"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Cell, Frame, RobotState, Trace } from "@/lib/runs";

const CELL = 36;
const TOKENS = ["floor", "grid-line", "shelf", "shelf-edge", "blocked", "blocked-fill", "broken", "slowed", "mode-pickup", "mode-dropoff", "mode-return", "mode-idle", "robot-ink", "focus"] as const;
type Palette = Record<(typeof TOKENS)[number], string>;

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(TOKENS.map((name) => [name, style.getPropertyValue(`--${name}`).trim() || "#888"])) as Palette;
}

function modeColor(palette: Palette, mode: RobotState["mode"]): string {
  return { to_pickup: palette["mode-pickup"], to_dropoff: palette["mode-dropoff"], returning: palette["mode-return"], idle: palette["mode-idle"] }[mode];
}

function center(cell: Cell): [number, number] {
  return [cell[0] * CELL + CELL / 2, cell[1] * CELL + CELL / 2];
}

function fillCell(context: CanvasRenderingContext2D, cell: Cell, color: string, inset = 1) {
  context.fillStyle = color;
  context.fillRect(cell[0] * CELL + inset, cell[1] * CELL + inset, CELL - inset * 2, CELL - inset * 2);
}

export function recordedTrail(trace: Trace, tick: number, robot: number, length = 14): Cell[] {
  const cells: Cell[] = [];
  for (let t = Math.max(0, tick - length); t <= tick; t += 1) {
    const state = trace.frames[t]?.robots[robot];
    if (state) cells.push(state.position);
  }
  return cells;
}

function lerp(a: [number, number], b: [number, number], k: number): [number, number] {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

function render(canvas: HTMLCanvasElement, trace: Trace, frame: Frame, selected: number | null, palette: Palette, from: Frame | null = null, k = 1) {
  const at = (index: number): [number, number] => {
    const target = center(frame.robots[index]!.position);
    const origin = from?.robots[index];
    return origin && k < 1 ? lerp(center(origin.position), target, k) : target;
  };
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(trace.width * CELL, trace.height * CELL));
  const width = Math.ceil(trace.width * CELL * ratio);
  const height = Math.ceil(trace.height * CELL * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = palette.floor;
  context.fillRect(0, 0, trace.width * CELL, trace.height * CELL);
  context.strokeStyle = palette["grid-line"];
  context.lineWidth = 1;
  for (let x = 0; x <= trace.width; x += 1) {
    context.beginPath();
    context.moveTo(x * CELL + 0.5, 0);
    context.lineTo(x * CELL + 0.5, trace.height * CELL);
    context.stroke();
  }
  for (let y = 0; y <= trace.height; y += 1) {
    context.beginPath();
    context.moveTo(0, y * CELL + 0.5);
    context.lineTo(trace.width * CELL, y * CELL + 0.5);
    context.stroke();
  }
  for (const wall of trace.walls) {
    fillCell(context, wall, palette.shelf);
    context.fillStyle = palette["shelf-edge"];
    context.fillRect(wall[0] * CELL + 4, wall[1] * CELL + CELL - 5, CELL - 8, 1);
  }
  for (const cell of frame.blocked) {
    fillCell(context, cell, palette["blocked-fill"]);
    const x = cell[0] * CELL;
    const y = cell[1] * CELL;
    context.strokeStyle = palette.blocked;
    context.lineWidth = 2;
    context.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
    context.beginPath();
    context.moveTo(x + 6, y + CELL - 6);
    context.lineTo(x + CELL - 6, y + 6);
    context.stroke();
  }
  frame.robots.forEach((robot, index) => {
    if (!robot.goal) return;
    const isSelected = selected === index;
    const color = modeColor(palette, robot.mode);
    const [fx, fy] = at(index);
    const [tx, ty] = center(robot.goal);
    context.strokeStyle = color;
    context.globalAlpha = isSelected ? 1 : 0.5;
    context.setLineDash([5, 3]);
    context.lineWidth = isSelected ? 2.5 : 1.5;
    context.beginPath();
    context.moveTo(fx, fy);
    context.lineTo(tx, ty);
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;
    context.beginPath();
    context.moveTo(tx, ty - 7);
    context.lineTo(tx + 7, ty);
    context.lineTo(tx, ty + 7);
    context.lineTo(tx - 7, ty);
    context.closePath();
    context.stroke();
  });
  if (selected !== null) {
    const cells = recordedTrail(trace, frame.tick, selected);
    context.strokeStyle = palette.focus;
    context.fillStyle = palette.focus;
    context.lineWidth = 3;
    context.beginPath();
    cells.forEach((cell, index) => {
      const previous = cells[index - 1];
      if (previous && Math.abs(cell[0] - previous[0]) + Math.abs(cell[1] - previous[1]) === 1) {
        context.moveTo(...center(previous));
        context.lineTo(...center(cell));
      }
    });
    context.stroke();
  }
  frame.robots.forEach((robot, index) => {
    const [x, y] = at(index);
    context.fillStyle = robot.broken ? palette.broken : modeColor(palette, robot.mode);
    context.beginPath();
    context.roundRect(x - 12, y - 12, 24, 24, 4);
    context.fill();
    if (robot.slowed) {
      context.strokeStyle = palette.slowed;
      context.lineWidth = 3;
      context.beginPath();
      context.roundRect(x - 15, y - 15, 30, 30, 5);
      context.stroke();
    }
    if (selected === index) {
      context.strokeStyle = palette.focus;
      context.lineWidth = 2;
      context.strokeRect(x - 16, y - 16, 32, 32);
    }
    context.fillStyle = palette["robot-ink"];
    context.font = "700 15px ui-monospace, monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(robot.broken ? "x" : String(index), x, y + 0.5, 23);
  });
}

export function describeFrame(frame: Frame): string {
  const broken = frame.robots.filter((robot) => robot.broken).length;
  const slowed = frame.robots.filter((robot) => robot.slowed).length;
  return `Tick ${frame.tick}: ${frame.robots.length} robots, ${broken} broken, ${slowed} slowed, ${frame.blocked.length} blocked cells, ${frame.completed} tasks completed.`;
}

function easeOut(k: number): number {
  return 1 - (1 - k) ** 3;
}

export function GridCanvas({ trace, frame, selected = null, onSelect, label, ease = 0, className = "" }: { trace: Trace; frame: Frame; selected?: number | null; onSelect?: (robot: number | null) => void; label: string; ease?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef<Frame | null>(null);
  const [theme, setTheme] = useState(0);
  useEffect(() => {
    const bump = () => setTheme((value) => value + 1);
    window.addEventListener("themechange", bump);
    return () => window.removeEventListener("themechange", bump);
  }, []);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const palette = readPalette();
    const from = shown.current;
    shown.current = frame;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!from || ease <= 0 || still || Math.abs(frame.tick - from.tick) !== 1) {
      render(canvas, trace, frame, selected, palette);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ease);
      render(canvas, trace, frame, selected, palette, from, easeOut(k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [trace, frame, selected, theme, ease]);
  const pick = (event: MouseEvent<HTMLCanvasElement>) => {
    if (!onSelect) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - bounds.left) / bounds.width) * trace.width);
    const y = Math.floor(((event.clientY - bounds.top) / bounds.height) * trace.height);
    const robot = frame.robots.findIndex(({ position }) => position[0] === x && position[1] === y);
    onSelect(robot >= 0 ? robot : null);
  };
  return (
    <canvas ref={ref} onClick={pick} role="img" aria-label={`${label}. ${describeFrame(frame)}`} className={`block h-auto w-full rounded-md border border-divider ${className}`} style={{ aspectRatio: `${trace.width} / ${trace.height}` }} />
  );
}
