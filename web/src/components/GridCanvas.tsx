import { useEffect, useRef } from "react";
import type { Cell, Frame, RobotState, Trace } from "../data";
import { modeColors, palette } from "../palette";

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

function drawFloor(context: CanvasRenderingContext2D, trace: Trace) {
  context.fillStyle = palette.floor;
  context.fillRect(0, 0, trace.width * CELL, trace.height * CELL);
  context.strokeStyle = palette.gridLine;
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
  trace.walls.forEach((wall) => fillCell(context, wall, palette.shelf, 3));
}

function drawBlocked(context: CanvasRenderingContext2D, cell: Cell) {
  fillCell(context, cell, "rgba(248, 113, 113, 0.18)");
  context.strokeStyle = palette.blocked;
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

function drawGoal(context: CanvasRenderingContext2D, robot: RobotState) {
  if (robot.goal === null) {
    return;
  }
  const color = modeColors[robot.mode];
  const [fromX, fromY] = center(robot.position);
  const [toX, toY] = center(robot.goal);
  context.strokeStyle = color;
  context.globalAlpha = 0.35;
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(fromX, fromY);
  context.lineTo(toX, toY);
  context.stroke();
  context.setLineDash([]);
  context.globalAlpha = 1;
  context.strokeRect(toX - 6, toY - 6, 12, 12);
}

function drawRobot(context: CanvasRenderingContext2D, robot: RobotState, index: number) {
  const [x, y] = center(robot.position);
  context.fillStyle = robot.broken ? palette.broken : modeColors[robot.mode];
  context.beginPath();
  context.arc(x, y, CELL * 0.34, 0, Math.PI * 2);
  context.fill();
  if (robot.slowed) {
    context.strokeStyle = palette.slowed;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x, y, CELL * 0.44, 0, Math.PI * 2);
    context.stroke();
  }
  context.fillStyle = "#09090b";
  context.font = "600 12px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(robot.broken ? "×" : String(index), x, y + 0.5);
}

export function describeFrame(frame: Frame): string {
  const broken = frame.robots.filter((robot) => robot.broken).length;
  const slowed = frame.robots.filter((robot) => robot.slowed).length;
  return (
    `Tick ${frame.tick}: ${frame.robots.length} robots, ${broken} broken, ${slowed} slowed, ` +
    `${frame.blocked.length} blocked cells, ${frame.completed} tasks completed.`
  );
}

export function GridCanvas({ trace, frame }: { trace: Trace; frame: Frame }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    canvas.width = trace.width * CELL * ratio;
    canvas.height = trace.height * CELL * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawFloor(context, trace);
    frame.blocked.forEach((cell) => drawBlocked(context, cell));
    frame.robots.forEach((robot) => drawGoal(context, robot));
    frame.robots.forEach((robot, index) => drawRobot(context, robot, index));
  }, [trace, frame]);

  return (
    <canvas
      ref={canvasRef}
      className="grid-canvas"
      role="img"
      aria-label={describeFrame(frame)}
      style={{ aspectRatio: `${trace.width} / ${trace.height}` }}
    />
  );
}
