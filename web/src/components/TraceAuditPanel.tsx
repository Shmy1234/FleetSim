import { useContext } from "react";
import { InjectedReplay } from "./ReplaySource";
import type { AuditReport, Violation } from "../traceAudit";

const DESCRIPTIONS: Record<Violation["kind"], string> = {
  vertex: "shared a cell",
  swap: "swapped cells",
  blocked: "entered a blocked aisle",
  wall: "stood on a wall",
  jump: "moved more than one cell",
};

function describeViolation(violation: Violation): string {
  const who =
    violation.robots.length === 1
      ? `robot ${violation.robots[0]}`
      : `robots ${violation.robots.join(" and ")}`;
  return `Tick ${violation.tick}: ${who} ${DESCRIPTIONS[violation.kind]} at (${violation.cell[0]}, ${violation.cell[1]})`;
}

export function TraceAuditPanel({ report }: { report: AuditReport }) {
  const injected = useContext(InjectedReplay);
  const count = report.violations.length;
  return (
    <section className="inspector-section" aria-labelledby="audit-title">
      <div className="panel-heading">
        <h2 id="audit-title">Replay audit</h2>
        <span className="eyebrow">Simulated grid trace</span>
      </div>
      <p className="caption">
        Checked in the browser over {report.ticksChecked}{" "}
        {injected ? "injected frames" : "recorded ticks"}. Aisles were blocked on{" "}
        {report.blockedTicks} ticks, with {report.replansWhileBlocked} robot replans during them.
      </p>
      {report.clean ? (
        <p className="good">No vertex, swap, wall, blocked-aisle or jump violations.</p>
      ) : (
        <div role="alert" className="collision-note">
          <p>
            {count} {count === 1 ? "violation" : "violations"} found.
          </p>
          <ul>
            {report.violations.slice(0, 5).map((violation) => (
              <li key={`${violation.kind}-${violation.tick}-${violation.robots.join("-")}`}>
                {describeViolation(violation)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
