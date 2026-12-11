import { getModeColors, getPalette, modeLabels, type Theme } from "../palette";
import type { RobotMode } from "../data";

const MODES: RobotMode[] = ["to_pickup", "to_dropoff", "returning", "idle"];

export function Legend({ theme = "dark" }: { theme?: Theme }) {
  const activePalette = getPalette(theme);
  const colors = getModeColors(theme);
  return (
    <ul className="legend" aria-label="Legend">
      {MODES.map((mode) => (
        <li key={mode}>
          <span className="swatch" aria-hidden="true" style={{ background: colors[mode] }} />
          {modeLabels[mode]}
        </li>
      ))}
      <li>
        <span className="swatch" aria-hidden="true" style={{ background: activePalette.broken }} />
        Broken down
      </li>
      <li>
        <span
          className="swatch"
          aria-hidden="true"
          style={{ border: `2px solid ${activePalette.slowed}` }}
        />
        Slowed
      </li>
      <li>
        <span
          className="swatch"
          aria-hidden="true"
          style={{ borderRadius: 2, border: `2px solid ${activePalette.blocked}` }}
        />
        Blocked aisle
      </li>
      <li>
        <span
          className="swatch"
          aria-hidden="true"
          style={{ borderRadius: 2, background: activePalette.shelf }}
        />
        Shelf
      </li>
    </ul>
  );
}
