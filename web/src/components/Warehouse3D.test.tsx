import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseTrace } from "../data";
import { traceFixture } from "../fixtures";
import { Warehouse3D } from "./Warehouse3D";
import { WarehouseStage } from "./WarehouseStage";

const noop = () => undefined;
const fakeContext = new Proxy({}, { get: () => noop });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderStage() {
  const trace = parseTrace(traceFixture);
  const frame = trace.frames[0]!;
  return render(<Warehouse3D trace={trace} frame={frame} selected={null} onSelect={vi.fn()} />);
}

describe("Warehouse3D", () => {
  it("rotates, tilts and resets the camera from buttons", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      fakeContext as unknown as CanvasRenderingContext2D,
    );
    renderStage();
    expect(screen.getByText("Heading 35°, tilt 50°")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Rotate left" }));
    fireEvent.click(screen.getByRole("button", { name: "Tilt down" }));
    expect(screen.getByText("Heading 20°, tilt 60°")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(screen.getByText("Heading 35°, tilt 50°")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/^3D view\. Tick/);
  });

  it("falls back to a message when the canvas has no 2D context", () => {
    renderStage();
    expect(screen.getByRole("status").textContent).toContain("Use the plan view");
  });
});

describe("WarehouseStage view toggle", () => {
  it("marks Plan as active when the canvas context is unavailable", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const trace = parseTrace(traceFixture);
    render(
      <WarehouseStage
        trace={trace}
        frame={trace.frames[0]!}
        selection={{ selected: null, onSelect: vi.fn() }}
      />,
    );

    expect(screen.getByRole("button", { name: "Plan", pressed: true })).toBeTruthy();
    expect(screen.getByRole("button", { name: "3D", pressed: false })).toBeTruthy();
  });

  it("starts in 3D and switches to the plan view", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      fakeContext as unknown as CanvasRenderingContext2D,
    );
    const trace = parseTrace(traceFixture);
    render(
      <WarehouseStage
        trace={trace}
        frame={trace.frames[0]!}
        selection={{ selected: null, onSelect: vi.fn() }}
      />,
    );
    expect(screen.getByRole("button", { name: "3D" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Plan" }));
    expect(screen.getByText("Warehouse grid")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "3D camera" })).toBeNull();
  });

  it("falls back to the plan view without a canvas context", () => {
    const trace = parseTrace(traceFixture);
    render(
      <WarehouseStage
        trace={trace}
        frame={trace.frames[0]!}
        selection={{ selected: null, onSelect: vi.fn() }}
      />,
    );
    expect(screen.getByText("Warehouse grid")).toBeTruthy();
    expect((screen.getByRole("button", { name: "3D" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
