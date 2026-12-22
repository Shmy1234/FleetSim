import { InjectedReplay } from "./ReplaySource";
import { useContext, useMemo } from "react";
import type { FailureEvent, Frame, Trace } from "../data";
import { auditTrace } from "../traceAudit";
import { TraceAuditPanel } from "./TraceAuditPanel";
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
  selectedFailure = null,
}: {
  trace: Trace;
  frame: Frame;
  onSeek?: (tick: number, index: number) => void;
  selectedFailure?: number | null;
}) {
  const injected = useContext(InjectedReplay);
  const audit = useMemo(() => auditTrace(trace), [trace]);
  const activeCount = trace.failures.filter(
    (failure) => failureStatus(failure, frame.tick) === "active",
  ).length;
  const inspected =
    selectedFailure === null
      ? trace.failures.find((failure) => failureStatus(failure, frame.tick) === "active")
      : trace.failures[selectedFailure];
  return (
    <div className="inspector">
      <section className="inspector-section" aria-labelledby="event-title">
        <div className="panel-heading">
          <h2 id="event-title">Event inspector</h2>
          <span className="eyebrow">Tick {frame.tick}</span>
        </div>
        {inspected ? (
          <div className="event-readout">
            <p>
              {FAILURE_LABELS[inspected.kind]} · {failureTarget(inspected)}
            </p>
            <p className="caption">
              {STATUS_LABELS[failureStatus(inspected, frame.tick)]} at tick {frame.tick} · steps{" "}
              {inspected.start}–{inspected.start + inspected.duration - 1}
              {inspected.kind === "blocked_aisle" && (
                <span>
                  {" "}
                  · blocked frames {inspected.start + 1}–
                  {Math.min(trace.frames.length - 1, inspected.start + inspected.duration)}. Cell{" "}
                  {frame.blocked.some(
                    ([x, y]) => x === inspected.cell[0] && y === inspected.cell[1],
                  )
                    ? "blocked"
                    : "open"}{" "}
                  in frame {frame.tick}.
                </span>
              )}
            </p>
          </div>
        ) : (
          <p className="caption">
            {trace.failures.length
              ? "Select a failure to inspect it."
              : "This run has no scheduled failures."}
          </p>
        )}
      </section>
      <section className="inspector-section" aria-labelledby="metrics-title">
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
            {frame.collisions === 1 ? "Collision detected" : "Collisions detected"} in the{" "}
            {injected ? "injected" : "recorded"} replay.
          </p>
        )}
      </section>
      <TraceAuditPanel report={audit} />
      <section
        className="inspector-section"
        id="failure-schedule"
        aria-labelledby="schedule-title"
        tabIndex={-1}
      >
        <div className="panel-heading schedule-heading">
          <h2 id="schedule-title">Failure schedule</h2>
          {trace.failures.length > 0 && (
            <span className={activeCount > 0 ? "active-count" : "caption"}>
              {activeCount} active · {trace.failures.length} total
            </span>
          )}
        </div>
        <p className="caption">
          Active means scheduled for this step. The schedule excludes the end tick. The map shows
          the frame before the step, so changes appear one frame later.
        </p>
        {trace.failures.length === 0 ? (
          <p className="caption">No failures injected in this run.</p>
        ) : (
          <ol className="timeline" aria-label="Failure schedule" role="list">
            {trace.failures.map((failure, index) => {
              const status = failureStatus(failure, frame.tick);
              const title = `${FAILURE_LABELS[failure.kind]} · ${failureTarget(failure)}`;
              const range = `t${failure.start}–${failure.start + failure.duration}`;
              return (
                <li
                  key={index}
                  className={status}
                  data-status={status}
                  data-selected={index === selectedFailure}
                >
                  <button
                    type="button"
                    className="timeline-button"
                    aria-current={status === "active" ? "step" : undefined}
                    aria-pressed={index === selectedFailure}
                    onClick={() => onSeek?.(failure.start, index)}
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
    </div>
  );
}
