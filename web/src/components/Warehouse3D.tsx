import { useReplaySource } from "./ReplaySource";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Cell, Frame, Trace } from "../data";
import { getModeColors, palette } from "../palette";
import {
  buildScene,
  clampCamera,
  DEFAULT_CAMERA,
  HEIGHTS,
  pickRobot,
  project,
  type Camera,
  type Point3,
  type SceneItem,
} from "../projection";
import { describeFrame } from "./GridCanvas";

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 600;

export function fitScale(trace: Trace, zoom: number): number {
  const diagonal = Math.hypot(trace.width, trace.height);
  return (Math.min(VIEW_WIDTH, VIEW_HEIGHT * 1.4) / (diagonal * 1.08)) * zoom;
}

type Draw = CanvasRenderingContext2D;

function polygon(context: Draw, points: { x: number; y: number }[], fill: string, stroke?: string) {
  context.beginPath();
  points.forEach((point, index) =>
    index === 0 ? context.moveTo(point.x, point.y) : context.lineTo(point.x, point.y),
  );
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = 1;
    context.stroke();
  }
}

function drawBox(
  context: Draw,
  trace: Trace,
  camera: Camera,
  cell: Cell,
  height: number,
  colors: { top: string; side: string; edge: string },
  inset: number,
) {
  const [x, y] = cell;
  const corners: [number, number][] = [
    [x + inset, y + inset],
    [x + 1 - inset, y + inset],
    [x + 1 - inset, y + 1 - inset],
    [x + inset, y + 1 - inset],
  ];
  const at = (corner: [number, number], z: number) =>
    project([corner[0], corner[1], z] as Point3, trace, camera);
  const sides = corners
    .map((corner, index) => {
      const next = corners[(index + 1) % 4] ?? corner;
      const bottom = at(corner, 0);
      const across = at(next, 0);
      const face = [bottom, across, at(next, height), at(corner, height)];
      return { face, depth: (bottom.depth + across.depth) / 2 };
    })
    .sort((a, b) => a.depth - b.depth);
  sides.forEach(({ face }) => polygon(context, face, colors.side, colors.edge));
  polygon(
    context,
    corners.map((corner) => at(corner, height)),
    colors.top,
    colors.edge,
  );
}

function drawFloor(context: Draw, trace: Trace, camera: Camera) {
  const corner = (x: number, y: number) => project([x, y, 0], trace, camera);
  polygon(
    context,
    [
      corner(0, 0),
      corner(trace.width, 0),
      corner(trace.width, trace.height),
      corner(0, trace.height),
    ],
    palette.floor,
    palette.axis,
  );
  context.strokeStyle = palette.gridLine;
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 1; x < trace.width; x += 1) {
    const a = corner(x, 0);
    const b = corner(x, trace.height);
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
  }
  for (let y = 1; y < trace.height; y += 1) {
    const a = corner(0, y);
    const b = corner(trace.width, y);
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
  }
  context.stroke();
}

function drawItem(
  context: Draw,
  trace: Trace,
  camera: Camera,
  item: SceneItem,
  selected: number | null,
) {
  if (item.kind !== "robot") {
    const shelf = item.kind === "shelf";
    drawBox(
      context,
      trace,
      camera,
      item.cell,
      shelf ? HEIGHTS.shelf : HEIGHTS.blocked,
      shelf
        ? { top: palette.shelf, side: palette.shelfEdge, edge: palette.axis }
        : { top: palette.blocked, side: palette.blockedFill, edge: palette.blocked },
      shelf ? 0.04 : 0.12,
    );
    return;
  }
  const color = item.broken ? palette.broken : getModeColors()[item.mode];
  const edge =
    item.robot === selected ? palette.selection : item.slowed ? palette.slowed : palette.robotInk;
  drawBox(
    context,
    trace,
    camera,
    item.cell,
    HEIGHTS.robot,
    { top: color, side: color, edge },
    0.18,
  );
  const top = project([item.cell[0] + 0.5, item.cell[1] + 0.5, HEIGHTS.robot], trace, camera);
  context.fillStyle = palette.robotInk;
  context.font = `700 ${Math.max(10, Math.round(camera.scale * 0.42))}px ui-monospace, monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(item.broken ? "×" : String(item.robot), top.x, top.y);
  if (item.robot === selected) {
    context.strokeStyle = palette.selection;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(top.x, top.y, camera.scale * 0.55, 0, Math.PI * 2);
    context.stroke();
  }
}

export function renderScene(
  context: Draw,
  trace: Trace,
  frame: Frame,
  camera: Camera,
  selected: number | null,
) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  context.setTransform(1, 0, 0, 1, VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
  drawFloor(context, trace, camera);
  buildScene(trace, frame, camera).forEach((item) =>
    drawItem(context, trace, camera, item, selected),
  );
}

interface Props {
  trace: Trace;
  frame: Frame;
  selected: number | null;
  onSelect: (robot: number | null) => void;
  onUnsupported?: () => void;
}

export function Warehouse3D({ trace, frame, selected, onSelect, onUnsupported }: Props) {
  const source = useReplaySource();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [view, setView] = useState({
    yaw: DEFAULT_CAMERA.yaw,
    pitch: DEFAULT_CAMERA.pitch,
    zoom: 1,
  });
  const camera = clampCamera({
    yaw: view.yaw,
    pitch: view.pitch,
    scale: fitScale(trace, view.zoom),
  });
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) {
      setUnsupported(true);
      onUnsupported?.();
      return;
    }
    renderScene(context, trace, frame, camera, selected);
  }, [trace, frame, camera.yaw, camera.pitch, camera.scale, selected]);

  const turn = (yaw: number, pitch = 0) =>
    setView((current) => ({
      ...current,
      yaw: current.yaw + yaw,
      pitch: Math.min(85, Math.max(20, current.pitch + pitch)),
    }));
  const zoomBy = (factor: number) =>
    setView((current) => ({ ...current, zoom: Math.min(3, Math.max(0.5, current.zoom * factor)) }));

  const toScene = (event: PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / (bounds.width || 1)) * VIEW_WIDTH - VIEW_WIDTH / 2,
      y: ((event.clientY - bounds.top) / (bounds.height || 1)) * VIEW_HEIGHT - VIEW_HEIGHT / 2,
    };
  };

  if (unsupported) {
    return (
      <p className="caption" role="status">
        3D view needs canvas support. Use the plan view.
      </p>
    );
  }

  return (
    <div className="scene-3d">
      <div className="scene-controls" role="group" aria-label="3D camera">
        <button className="button" type="button" onClick={() => turn(-15)}>
          Rotate left
        </button>
        <button className="button" type="button" onClick={() => turn(15)}>
          Rotate right
        </button>
        <button className="button" type="button" onClick={() => turn(0, 10)}>
          Tilt down
        </button>
        <button className="button" type="button" onClick={() => turn(0, -10)}>
          Tilt up
        </button>
        <button
          className="button"
          type="button"
          aria-label="Zoom 3D view in"
          onClick={() => zoomBy(1.25)}
        >
          +
        </button>
        <button
          className="button"
          type="button"
          aria-label="Zoom 3D view out"
          onClick={() => zoomBy(0.8)}
        >
          −
        </button>
        <button
          className="button"
          type="button"
          onClick={() => setView({ yaw: DEFAULT_CAMERA.yaw, pitch: DEFAULT_CAMERA.pitch, zoom: 1 })}
        >
          Reset view
        </button>
        <span className="caption" aria-live="polite">
          Heading {Math.round(camera.yaw)}°, tilt {Math.round(camera.pitch)}°
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="scene-canvas"
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
        role="img"
        aria-label={`3D view. ${describeFrame(frame)} ${source}.${selected === null ? "" : ` Robot ${selected} selected.`}`}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, moved: false };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) + Math.abs(dy) < 3) return;
          drag.current = { x: event.clientX, y: event.clientY, moved: true };
          turn(dx * 0.4, dy * 0.3);
        }}
        onPointerUp={(event) => {
          const start = drag.current;
          drag.current = null;
          if (start?.moved) return;
          const point = toScene(event);
          const robot = pickRobot(trace, frame, camera, point.x, point.y);
          if (robot !== null) onSelect(robot);
        }}
        onPointerLeave={() => {
          drag.current = null;
        }}
      />
      <p className="caption">
        Drag to orbit. Grid simulation drawn in 3D on the CPU; not a physics model.
      </p>
    </div>
  );
}
