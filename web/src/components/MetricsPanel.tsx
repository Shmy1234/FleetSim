import type { Frame, Trace } from "../data";
import { formatNumber } from "../stats";

const FAILURE_LABELS = {
  breakdown: "Breakdown",
  blocked_aisle: "Blocked aisle",
  slowed: "Slowed robot",
} as const;

function failureTarget(trace: Trace, index: number): string {
  const failure = trace.failures[index];
  if (failure === undefined) {
    return "";
  }
  return failure.kind === "blocked_aisle"
    ? `cell ${failure.cell[0]},${failure.cell[1]}`
    : `robot ${failure.robot}`;
}

export function MetricsPanel({ trace, frame }: { trace: Trace; frame: Frame }) {
  return (
    <section className="panel" aria-labelledby="metrics-title">
      <h2 id="metrics-title">Replay metrics</h2>
      <p className="caption">Simulated counters, cumulative to tick {frame.tick}.</p>
      <dl className="stats">
        <dt>Tasks completed</dt>
        <dd>{frame.completed}</dd>
        <dt>Collisions</dt>
        <dd className={frame.collisions === 0 ? "good" : undefined}>{frame.collisions}</dd>
        <dt>Deadlocks detected</dt>
        <dd>{frame.deadlocks}</dd>
        <dt>Robots replanned</dt>
        <dd>{formatNumber(frame.replanned)}</dd>
        <dt>Search expansions</dt>
        <dd>{formatNumber(frame.expansions)}</dd>
      </dl>
      <h2>Failure schedule</h2>
      {trace.failures.length === 0 ? (
        <p className="caption">No failures injected in this run.</p>
      ) : (
        <ol className="timeline">
          {trace.failures.map((failure, index) => {
            const active =
              frame.tick >= failure.start && frame.tick < failure.start + failure.duration;
            return (
              <li key={index} className={active ? "active" : undefined}>
                <span>
                  {FAILURE_LABELS[failure.kind]} · {failureTarget(trace, index)}
                  <small className="failure-status">
                    {active ? "Active" : frame.tick < failure.start ? "Scheduled" : "Ended"}
                  </small>
                </span>
                <span>
                  t{failure.start}–{failure.start + failure.duration}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
