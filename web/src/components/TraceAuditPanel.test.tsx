import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TraceAuditPanel } from "./TraceAuditPanel";

afterEach(cleanup);

describe("TraceAuditPanel", () => {
  it("states a clean recorded replay", () => {
    render(
      <TraceAuditPanel
        report={{
          clean: true,
          ticksChecked: 120,
          blockedTicks: 30,
          replansWhileBlocked: 4,
          violations: [],
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Replay audit" })).toBeTruthy();
    expect(
      screen.getByText(/No vertex, swap, wall, blocked-aisle or jump violations/),
    ).toBeTruthy();
    expect(screen.getByText(/120 recorded ticks/)).toBeTruthy();
    expect(screen.getByText(/simulated/i)).toBeTruthy();
  });

  it("lists the first violation", () => {
    render(
      <TraceAuditPanel
        report={{
          clean: false,
          ticksChecked: 3,
          blockedTicks: 1,
          replansWhileBlocked: 0,
          violations: [{ kind: "blocked", tick: 2, robots: [4], cell: [1, 0] }],
        }}
      />,
    );
    expect(screen.getByRole("alert").textContent).toContain("1 violation");
    expect(screen.getByText(/Tick 2: robot 4 entered a blocked aisle at \(1, 0\)/)).toBeTruthy();
  });
});
