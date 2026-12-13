import { ScenerySync } from "./ScenerySync";

type Row = { y: number; height: number; unit: number; gap: number; offset: number; fill: string };

function Racks({ row, width }: { row: Row; width: number }) {
  const units: number[] = [];
  for (let x = -row.offset; x < width; x += row.unit + row.gap) units.push(x);
  const shelves = [0.25, 0.5, 0.75];
  return (
    <g fill={row.fill}>
      {units.map((x) => (
        <g key={x}>
          <rect x={x} y={row.y} width={row.unit} height={row.height} rx={1.5} />
          {shelves.map((s) => (
            <rect key={s} x={x + 2} y={row.y + row.height * s} width={row.unit - 4} height={Math.max(1, row.height * 0.025)} fill="var(--bg)" opacity={0.45} />
          ))}
        </g>
      ))}
    </g>
  );
}

const W = 1600;

export function FogAisles({ still = false, className = "" }: { still?: boolean; className?: string }) {
  return (
    <div className={`scenery ${still ? "scenery-still" : ""} ${className}`} aria-hidden="true" data-scenery>
      <svg className="scenery-layer" data-depth="0.08" viewBox={`0 0 ${W} 600`} preserveAspectRatio="xMidYMax slice">
        <Racks width={W} row={{ y: 250, height: 90, unit: 46, gap: 26, offset: 10, fill: "var(--rack-far)" }} />
      </svg>
      <div className="fog fog-a" />
      <svg className="scenery-layer" data-depth="0.18" viewBox={`0 0 ${W} 600`} preserveAspectRatio="xMidYMax slice">
        <Racks width={W} row={{ y: 300, height: 150, unit: 80, gap: 52, offset: 40, fill: "var(--rack-mid)" }} />
        <rect className="bot bot-a" x="110" y="430" width="16" height="16" rx="3" fill="var(--accent)" />
        <rect className="bot bot-b" x="770" y="430" width="16" height="16" rx="3" fill="var(--mode-dropoff)" />
        <rect x="1166" y="430" width="16" height="16" rx="3" fill="var(--blocked)" />
      </svg>
      <div className="fog fog-b" />
      <svg className="scenery-layer" data-depth="0.32" viewBox={`0 0 ${W} 600`} preserveAspectRatio="xMidYMax slice">
        <Racks width={W} row={{ y: 380, height: 230, unit: 130, gap: 96, offset: 70, fill: "var(--rack-near)" }} />
        <rect x="0" y="596" width={W} height="4" fill="var(--rack-near)" />
      </svg>
      <div className="fog fog-c" />
      {still ? null : <ScenerySync />}
    </div>
  );
}
