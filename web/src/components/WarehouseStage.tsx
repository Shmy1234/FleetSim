import { useRef, useState, type CSSProperties } from "react";
import type { Frame, RobotState, Trace } from "../data";
import { modeLabels } from "../palette";
import { GridCanvas } from "./GridCanvas";
import { Warehouse3D } from "./Warehouse3D";

const ZOOM_LEVELS = [100, 150, 200] as const;

function robotStatusText(robot: RobotState): string {
  return [modeLabels[robot.mode], robot.broken && "Broken down", robot.slowed && "Slowed"]
    .filter(Boolean)
    .join(" · ");
}

function RobotDetails({ robot }: { robot: RobotState }) {
  return (
    <dl className="robot-details">
      <div>
        <dt>Status</dt>
        <dd>{robotStatusText(robot)}</dd>
      </div>
      <div>
        <dt>Cell</dt>
        <dd>{robot.position.join(", ")}</dd>
      </div>
      <div>
        <dt>Goal</dt>
        <dd>{robot.goal?.join(", ") ?? "No goal"}</dd>
      </div>
    </dl>
  );
}

export function RobotInspector({
  frame,
  selected,
  onSelect,
}: {
  frame: Frame;
  selected: number | null;
  onSelect: (robot: number | null) => void;
}) {
  const robot = selected === null ? undefined : frame.robots[selected];
  return (
    <div className="robot-inspector">
      <div className="robot-inspector-bar">
        <label>
          <span className="caption">Inspect robot</span>
          <select
            value={robot ? (selected ?? "") : ""}
            onChange={(event) =>
              onSelect(event.target.value === "" ? null : Number(event.target.value))
            }
          >
            <option value="">All robots</option>
            {frame.robots.map((_, index) => (
              <option value={index} key={index}>
                Robot {index}
              </option>
            ))}
          </select>
        </label>
        {robot ? (
          <RobotDetails robot={robot} />
        ) : (
          <p className="caption">Select a robot to see its recorded position, status and goal.</p>
        )}
      </div>
      <details className="robot-roster">
        <summary>
          Robot table ({frame.robots.length} robots at tick {frame.tick})
        </summary>
        <div className="robot-table-wrap">
          <table className="robot-table">
            <thead>
              <tr>
                <th scope="col">Robot</th>
                <th scope="col">Status</th>
                <th scope="col">Cell</th>
                <th scope="col">Goal</th>
              </tr>
            </thead>
            <tbody>
              {frame.robots.map((entry, index) => (
                <tr key={index} className={selected === index ? "selected" : undefined}>
                  <th scope="row">
                    <button
                      type="button"
                      className="button robot-select-button"
                      aria-pressed={selected === index}
                      onClick={() => onSelect(selected === index ? null : index)}
                    >
                      Robot {index}
                    </button>
                  </th>
                  <td>{robotStatusText(entry)}</td>
                  <td>{entry.position.join(", ")}</td>
                  <td>{entry.goal?.join(", ") ?? "No goal"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

interface StageProps {
  trace: Trace;
  frame: Frame;
  selection: { selected: number | null; onSelect: (robot: number | null) => void };
}

export function WarehouseStage({ trace, frame, selection }: StageProps) {
  const { selected, onSelect } = selection;
  const [zoomIndex, setZoomIndex] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const zoom = ZOOM_LEVELS[zoomIndex] ?? ZOOM_LEVELS[0];
  const [mode, setMode] = useState<"3d" | "plan">("3d");
  const [fellBack, setFellBack] = useState(false);
  const viewToggle = (
    <div className="view-toggle" role="group" aria-label="Warehouse view">
      <button
        className="button"
        type="button"
        aria-pressed={mode === "3d"}
        disabled={fellBack}
        onClick={() => setMode("3d")}
      >
        3D
      </button>
      <button
        className="button"
        type="button"
        aria-pressed={mode === "plan"}
        onClick={() => setMode("plan")}
      >
        Plan
      </button>
    </div>
  );

  if (mode === "3d" && !fellBack) {
    return (
      <div className="warehouse">
        <div className="map-toolbar">
          <span className="eyebrow">Warehouse 3D</span>
          {viewToggle}
        </div>
        <Warehouse3D
          trace={trace}
          frame={frame}
          selected={selected}
          onSelect={onSelect}
          onUnsupported={() => {
            setMode("plan");
            setFellBack(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="warehouse">
      <div className="map-toolbar">
        <span className="eyebrow">Warehouse grid</span>
        {viewToggle}
        <div className="zoom-controls" role="group" aria-label="Map zoom">
          <button
            className="button icon-button"
            type="button"
            aria-label="Zoom out"
            aria-disabled={zoomIndex === 0}
            onClick={() => setZoomIndex((index) => Math.max(index - 1, 0))}
          >
            −
          </button>
          <button
            className="button fit-button"
            type="button"
            aria-label={`Fit ${zoom}%, reset warehouse map zoom`}
            onClick={() => {
              setZoomIndex(0);
              if (viewport.current) {
                viewport.current.scrollLeft = 0;
                viewport.current.scrollTop = 0;
              }
            }}
          >
            Fit <span>{zoom}%</span>
          </button>
          <button
            className="button icon-button"
            type="button"
            aria-label="Zoom in"
            aria-disabled={zoomIndex === ZOOM_LEVELS.length - 1}
            onClick={() => setZoomIndex((index) => Math.min(index + 1, ZOOM_LEVELS.length - 1))}
          >
            +
          </button>
        </div>
      </div>
      <div
        ref={viewport}
        role="region"
        className="map-viewport"
        data-zoomed={zoomIndex > 0}
        aria-label="Warehouse map"
        aria-describedby={zoomIndex > 0 ? "pan-hint" : undefined}
        tabIndex={zoomIndex > 0 ? 0 : -1}
        onKeyDown={(event) => {
          if (event.key.startsWith("Arrow") || event.key === " ") event.stopPropagation();
        }}
      >
        <div
          className="map-boundary"
          style={
            { "--zoom": zoom / 100, "--map-ratio": trace.width / trace.height } as CSSProperties
          }
        >
          <div className="map-axis map-axis-x" aria-hidden="true">
            <span>0</span>
            <span>X</span>
            <span>{trace.width - 1}</span>
          </div>
          <div className="map-axis map-axis-y" aria-hidden="true">
            <span>0</span>
            <span>Y</span>
            <span>{trace.height - 1}</span>
          </div>
          <GridCanvas trace={trace} frame={frame} selected={selected} onSelect={onSelect} />
        </div>
      </div>
      {zoomIndex > 0 && (
        <p id="pan-hint" className="caption pan-hint">
          Scroll the map or use the arrow keys while it is focused.
        </p>
      )}
    </div>
  );
}
