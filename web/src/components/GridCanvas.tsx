import { useEffect, useRef, type MouseEvent } from "react";
import type { Cell, Frame, RobotState, Trace } from "../data";
import { getModeColors, getPalette, type Palette, type Theme } from "../palette";
import { recordedTrail } from "../recordedBlockage";

const CELL = 36;

function fillCell(context: CanvasRenderingContext2D, cell: Cell, color: string, inset = 1) {
  context.fillStyle = color;
  context.fillRect(
    cell[0] * CELL + inset,
    cell[1] * CELL + inset,
    CELL - inset * 2,
    CELL - inset * 2,
  );
}

function drawFloor(context: CanvasRenderingContext2D, trace: Trace, activePalette: Palette) {
  context.fillStyle = activePalette.floor;
  context.fillRect(0, 0, trace.width * CELL, trace.height * CELL);
  context.strokeStyle = activePalette.gridLine;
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
    fillCell(context, wall, activePalette.shelf, 3);
    const x = wall[0] * CELL;
    const y = wall[1] * CELL;
    context.fillStyle = activePalette.shelfEdge;
    context.fillRect(x + 3, y + 3, CELL - 6, 2);
    context.fillRect(x + 7, y + CELL - 7, CELL - 14, 1);
  }
}

function drawBlocked(context: CanvasRenderingContext2D, cell: Cell, activePalette: Palette) {
  fillCell(context, cell, activePalette.blockedFill);
  context.strokeStyle = activePalette.blocked;
  context.lineWidth = 2;
  const x = cell[0] * CELL;
  const y = cell[1] * CELL;
  context.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
  context.beginPath();
  context.moveTo(x + 6, y + CELL - 6);
  context.lineTo(x + CELL - 6, y + 6);
  context.stroke();
}

function center(cell: Cell): [number, number] {
  return [cell[0] * CELL + CELL / 2, cell[1] * CELL + CELL / 2];
}

function drawTrail(context: CanvasRenderingContext2D, cells: Cell[], color: string) {
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = 3;
  context.beginPath();
  cells.forEach((cell, index) => {
    const previous = cells[index - 1];
    const [x, y] = center(cell);
    if (previous && Math.abs(cell[0] - previous[0]) + Math.abs(cell[1] - previous[1]) === 1) {
      context.moveTo(...center(previous));
      context.lineTo(x, y);
    }
  });
  context.stroke();
  for (const cell of cells) {
    const [x, y] = center(cell);
    context.fillRect(x - 3, y - 3, 6, 6);
  }
}

function drawGoal(
  context: CanvasRenderingContext2D,
  robot: RobotState,
  colors: Record<RobotState["mode"], string>,
  selected: boolean,
) {
  if (robot.goal === null) {
    return;
  }
  const color = colors[robot.mode];
  const [fromX, fromY] = center(robot.position);
  const [toX, toY] = center(robot.goal);
  context.strokeStyle = color;
  context.globalAlpha = selected ? 1 : 0.52;
  context.setLineDash([5, 3]);
  context.lineWidth = selected ? 2.5 : 1.5;
  context.beginPath();
  context.moveTo(fromX, fromY);
  context.lineTo(toX, toY);
  context.stroke();
  context.setLineDash([]);
  context.globalAlpha = 1;
  context.beginPath();
  context.moveTo(toX, toY - 7);
  context.lineTo(toX + 7, toY);
  context.lineTo(toX, toY + 7);
  context.lineTo(toX - 7, toY);
  context.closePath();
  context.stroke();
}

function drawRobot(
  context: CanvasRenderingContext2D,
  robot: RobotState,
  index: number,
  activePalette: Palette,
  colors: Record<RobotState["mode"], string>,
  selected: boolean,
) {
  const [x, y] = center(robot.position);
  context.fillStyle = robot.broken ? activePalette.broken : colors[robot.mode];
  context.beginPath();
  context.arc(x, y, CELL * 0.34, 0, Math.PI * 2);
  context.fill();
  if (robot.slowed) {
    context.strokeStyle = activePalette.slowed;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x, y, CELL * 0.44, 0, Math.PI * 2);
    context.stroke();
  }
  if (selected) {
    context.strokeStyle = activePalette.selection;
    context.lineWidth = 2;
    context.strokeRect(x - 16, y - 16, 32, 32);
  }
  context.fillStyle = activePalette.robotInk;
  context.font = "700 16px ui-monospace, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(robot.broken ? "×" : String(index), x, y + 0.5, 23);
}

export function describeFrame(frame: Frame): string {
  const broken = frame.robots.filter((robot) => robot.broken).length;
  const slowed = frame.robots.filter((robot) => robot.slowed).length;
  return (
    `Tick ${frame.tick}: ${frame.robots.length} robots, ${broken} broken, ${slowed} slowed, ` +
    `${frame.blocked.length} blocked cells, ${frame.completed} tasks completed.`
  );
}

interface GridProps {
  trace: Trace;
  frame: Frame;
  theme: Theme;
  selected: number | null;
  onSelect: (robot: number | null) => void;
}

function renderGrid(canvas: HTMLCanvasElement, { trace, frame, theme, selected }: GridProps) {
  const ratio = Math.min(
    window.devicePixelRatio || 1,
    2,
    4096 / Math.max(trace.width * CELL, trace.height * CELL),
  );
  const width = Math.ceil(trace.width * CELL * ratio);
  const height = Math.ceil(trace.height * CELL * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  const activePalette = getPalette(theme);
  const colors = getModeColors(theme);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawFloor(context, trace, activePalette);
  frame.blocked.forEach((cell) => drawBlocked(context, cell, activePalette));
  frame.robots.forEach((robot, index) => drawGoal(context, robot, colors, selected === index));
  if (selected !== null)
    drawTrail(context, recordedTrail(trace, frame.tick, selected), activePalette.selection);
  frame.robots.forEach((robot, index) =>
    drawRobot(context, robot, index, activePalette, colors, selected === index),
  );
}

export function GridCanvas({ trace, frame, theme, selected, onSelect }: GridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current)
      renderGrid(canvasRef.current, { trace, frame, theme, selected, onSelect });
  }, [trace, frame, theme, selected, onSelect]);

  const selectCell = (event: MouseEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - bounds.left) / bounds.width) * trace.width);
    const y = Math.floor(((event.clientY - bounds.top) / bounds.height) * trace.height);
    const robot = frame.robots.findIndex(({ position }) => position[0] === x && position[1] === y);
    if (robot >= 0) onSelect(robot);
  };

  return (
    <canvas
      ref={canvasRef}
      className="grid-canvas"
      role="img"
      aria-label={`${describeFrame(frame)} Recorded simulation.${selected === null ? "" : ` Robot ${selected} selected.`}`}
      style={{ aspectRatio: `${trace.width} / ${trace.height}` }}
      onClick={selectCell}
    />
  );
}
