import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseBench, parseTrace } from "../data";
import { benchFixture, traceFixture } from "../fixtures";
import { BenchmarkPanel } from "./BenchmarkPanel";
import { MetricsPanel, failureStatus } from "./MetricsPanel";

afterEach(cleanup);

describe("failureStatus", () => {
  const event = {
    kind: "blocked_aisle" as const,
    start: 5,
    duration: 3,
    robot: -1,
    cell: [1, 1] as const,
  };

  it("classifies scheduled, active, and ended ticks cleanly", () => {
    expect(failureStatus(event, 4)).toBe("scheduled");
    expect(failureStatus(event, 5)).toBe("active");
    expect(failureStatus(event, 7)).toBe("active");
    expect(failureStatus(event, 8)).toBe("ended");
  });
});

describe("MetricsPanel", () => {
  it("displays empty failure copy when no failures were injected", () => {
    const trace = parseTrace({ ...traceFixture, failures: [] });
    const frame = trace.frames[0];
    expect(frame).toBeDefined();
    if (frame === undefined) return;
    render(<MetricsPanel trace={trace} frame={frame} />);
    expect(screen.getByText("No failures injected in this run.")).toBeTruthy();
  });

  it("marks active failures with aria-current and seeks on click", () => {
    const trace = parseTrace(traceFixture);
    const frame = trace.frames[1];
    expect(frame).toBeDefined();
    if (frame === undefined) return;
    const onSeek = vi.fn();
    render(<MetricsPanel trace={trace} frame={frame} onSeek={onSeek} />);
    const button = screen.getByRole("button", { name: /Blocked aisle/ });
    expect(button.getAttribute("aria-current")).toBe("step");
    fireEvent.click(button);
    expect(onSeek).toHaveBeenCalledWith(1, 0);
  });

  it("displays an explicit collision notice when recorded collisions are present", () => {
    const trace = parseTrace(traceFixture);
    const baseFrame = trace.frames[0];
    expect(baseFrame).toBeDefined();
    if (baseFrame === undefined) return;
    const { rerender } = render(
      <MetricsPanel trace={trace} frame={{ ...baseFrame, collisions: 1 }} />,
    );
    expect(screen.getByText("Independent checker")).toBeTruthy();
    expect(screen.getByText("Collision detected in the recorded replay.")).toBeTruthy();

    rerender(<MetricsPanel trace={trace} frame={{ ...baseFrame, collisions: 2 }} />);
    expect(screen.getByText("Collisions detected in the recorded replay.")).toBeTruthy();
  });
});

describe("BenchmarkPanel", () => {
  it("renders accessible empty, loading, and populated comparison states", () => {
    const { rerender } = render(<BenchmarkPanel bench={null} loading={true} />);
    expect(screen.getByText("Loading paired benchmark runs...")).toBeTruthy();

    rerender(<BenchmarkPanel bench={null} loading={false} />);
    expect(screen.getByText(/Pending native run/)).toBeTruthy();

    rerender(<BenchmarkPanel bench={parseBench(benchFixture)} />);
    const region = screen.getByRole("region", { name: "Planner comparison table" });
    expect(region.tabIndex).toBe(0);
    expect(screen.getAllByRole("columnheader").length).toBe(5);
    expect(screen.getAllByRole("rowheader").length).toBe(7);
    expect(screen.getByText("measured")).toBeTruthy();
  });
});
