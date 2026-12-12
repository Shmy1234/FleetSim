import type { RecordedBlockage } from "../recordedBlockage";

function aisleState(blockage: RecordedBlockage, tick: number) {
  if (tick < blockage.before || tick > blockage.cleared) return "Recorded blockage";
  if (tick < blockage.blocked) return "Aisle open";
  if (tick < blockage.cleared) return "Aisle blocked";
  return "Aisle reopened";
}

export function BlockageReplay({
  blockage,
  tick,
  reduced,
  onShow,
}: {
  blockage: RecordedBlockage;
  tick: number;
  reduced: boolean;
  onShow: () => void;
}) {
  return (
    <div className="blockage-replay">
      <button
        className="button primary"
        type="button"
        onClick={onShow}
        aria-describedby="blockage-description"
      >
        {reduced ? "Show aisle blockage" : "Watch aisle blockage"}
      </button>
      <p id="blockage-description" className="caption">
        {aisleState(blockage, tick)} · cell {blockage.cell.join(", ")} · ticks {blockage.before}–
        {blockage.cleared}
      </p>
    </div>
  );
}
