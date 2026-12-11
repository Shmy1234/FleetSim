import { modeColors, modeLabels, palette } from "../palette";
import type { RobotMode } from "../data";

const MODES: RobotMode[] = ["to_pickup", "to_dropoff", "returning", "idle"];

export function Legend() {
  return (
    <ul className="legend" aria-label="Legend">
      {MODES.map((mode) => (
        <li key={mode}>
          <span className="swatch" style={{ background: modeColors[mode] }} />
          {modeLabels[mode]}
        </li>
      ))}
      <li>
        <span className="swatch" style={{ background: palette.broken }} />
        Broken down
      </li>
      <li>
        <span className="swatch" style={{ border: `2px solid ${palette.slowed}` }} />
        Slowed
      </li>
      <li>
        <span
          className="swatch"
          style={{ borderRadius: 2, border: `2px solid ${palette.blocked}` }}
        />
        Blocked aisle
      </li>
      <li>
        <span className="swatch" style={{ borderRadius: 2, background: palette.shelf }} />
        Shelf
      </li>
    </ul>
  );
}
