import { getModeColors, modeLabels, palette } from "../palette";
import type { RobotMode } from "../data";

const MODES: RobotMode[] = ["to_pickup", "to_dropoff", "returning", "idle"];

export function Legend({ hasTrail }: { hasTrail: boolean }) {
  const colors = getModeColors();
  return (
    <div className="map-key">
      <ul className="legend" aria-label="Warehouse map symbols">
        {MODES.map((mode) => (
          <li key={mode}>
            <span className="swatch" aria-hidden="true" style={{ background: colors[mode] }} />
            {modeLabels[mode]}
          </li>
        ))}
        <li>
          <span className="swatch broken" aria-hidden="true" style={{ color: palette.broken }}>
            ×
          </span>
          Broken down
        </li>
        <li>
          <span
            className="swatch slowed"
            aria-hidden="true"
            style={{ borderColor: palette.slowed }}
          />
          Slowed
        </li>
        <li>
          <span className="swatch blocked" aria-hidden="true" style={{ color: palette.blocked }}>
            ╱
          </span>
          Blocked aisle
        </li>
        <li>
          <span className="swatch shelf" aria-hidden="true" style={{ background: palette.shelf }} />
          Shelf
        </li>
        <li>
          <span className="swatch goal" aria-hidden="true" />
          Goal
        </li>
      </ul>
      <p className="caption">
        Dashed lines connect robots to recorded goals. Planned routes are unavailable in the trace.
      </p>
      {hasTrail && (
        <p className="caption">
          <span
            className="trail-key"
            style={{ borderTopColor: palette.selection }}
            aria-hidden="true"
          />{" "}
          Solid trail shows recent recorded cells for the selected robot.
        </p>
      )}
    </div>
  );
}
