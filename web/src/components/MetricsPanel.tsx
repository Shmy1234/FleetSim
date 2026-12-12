import type { FailureEvent, Frame, Trace } from "../data";
import { formatNumber } from "../stats";

const FAILURE_LABELS = {
  breakdown: "Breakdown",
  blocked_aisle: "Blocked aisle",
  slowed: "Slowed robot",
} as const;

export type FailureStatus = "active" | "scheduled" | "ended";

const STATUS_LABELS: Record<FailureStatus, string> = {
  active: "Active",
  scheduled: "Scheduled",
  ended: "Ended",
};

export function failureStatus(failure: FailureEvent, tick: number): FailureStatus {
  if (tick >= failure.start && tick < failure.start + failure.duration) {
    return "active";
  }
  return tick < failure.start ? "scheduled" : "ended";
}

function failureTarget(failure: FailureEvent): string {
  return failure.kind === "blocked_aisle"
    ? `cell ${failure.cell[0]},${failure.cell[1]}`
    : `robot ${failure.robot}`;
}

export function MetricsPanel({
  trace,
  frame,
  onSeek,
}: {
  trace: Trace;
  frame: Frame;
  onSeek?: (tick: number) => void;
}) {
  const activeCount = trace.failures.filter(
    (failure) => failureStatus(failure, frame.tick) === "active",
  ).length;
  return (
    <section className="panel inspector" aria-labelledby="metrics-title">
      <div className="inspector-heading">
        <div className="panel-heading">
          <h2 id="metrics-title">Replay metrics</h2>
          <span className="chip simulated">Simulated</span>
        </div>
        <p className="caption">Cumulative through tick {frame.tick}</p>
      </div>
      <dl className="stats">
        <dt>Tasks completed</dt>
        <dd>{frame.completed}</dd>
        <dt>
          Collisions <span className="metric-note">Independent checker</span>
        </dt>
        <dd className={frame.collisions === 0 ? "good" : "warn"}>{frame.collisions}</dd>
        <dt>Deadlocks detected</dt>
        <dd>{frame.deadlocks}</dd>
        <dt>Robots replanned</dt>
        <dd>{formatNumber(frame.replanned)}</dd>
        <dt>Search expansions</dt>
        <dd>{formatNumber(frame.expansions)}</dd>
      </dl>
      {frame.collisions > 0 && (
        <p className="collision-note">
          {frame.collisions === 1 ? "Collision detected" : "Collisions detected"} in the recorded
          replay.
        </p>
      )}
      <div className="panel-heading schedule-heading">
        <h3>Failure schedule</h3>
        {trace.failures.length > 0 && (
          <span className={activeCount > 0 ? "active-count" : "caption"}>
            {activeCount} active · {trace.failures.length} total
          </span>
        )}
      </div>
      {trace.failures.length === 0 ? (
        <p className="caption">No failures injected in this run.</p>
      ) : (
        <ol className="timeline" aria-label="Failure schedule" role="list">
          {trace.failures.map((failure, index) => {
            const status = failureStatus(failure, frame.tick);
            const title = `${FAILURE_LABELS[failure.kind]} · ${failureTarget(failure)}`;
            const range = `t${failure.start}–${failure.start + failure.duration}`;
            return (
              <li key={index} className={status} data-status={status}>
                <button
                  type="button"
                  className="timeline-button"
                  aria-current={status === "active" ? "step" : undefined}
                  onClick={() => onSeek?.(failure.start)}
                >
                  <span className="timeline-main">
                    <span>{title}</span>{" "}
                    <span className={`failure-status ${status}`}>{STATUS_LABELS[status]}</span>
                  </span>{" "}
                  <span className="timeline-range">
                    {range}
                    <span className="visually-hidden">
                      {" "}
                      ticks {failure.start} to {failure.start + failure.duration}. Jump to tick{" "}
                      {failure.start}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
