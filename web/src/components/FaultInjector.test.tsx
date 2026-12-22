import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseTrace } from "../data";
import { traceFixture } from "../fixtures";
import { FaultInjector, requestRun, type Poster } from "./FaultInjector";

afterEach(cleanup);

const trace = parseTrace(traceFixture);
const openCell = (() => {
  for (let y = 0; y < trace.height; y++)
    for (let x = 0; x < trace.width; x++)
      if (!trace.walls.some((wall) => wall[0] === x && wall[1] === y)) return [x, y] as const;
  throw new Error("no open cell");
})();
const wallCell = trace.walls[0]!;

function reply(status: number, body: unknown): Poster {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

function fill(x: number, y: number) {
  fireEvent.change(screen.getByLabelText("Aisle X"), { target: { value: String(x) } });
  fireEvent.change(screen.getByLabelText("Aisle Y"), { target: { value: String(y) } });
  fireEvent.change(screen.getByLabelText("Start tick"), { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText("Duration (ticks)"), { target: { value: "1" } });
}

describe("requestRun", () => {
  it("returns the parsed engine trace", async () => {
    const post = reply(200, traceFixture);
    const result = await requestRun(post, { planner: "global", seed: 1, blocks: [] });
    expect(result.frames.length).toBe(trace.frames.length);
    expect(post).toHaveBeenCalledWith("api/run", { planner: "global", seed: 1, blocks: [] });
  });

  it("surfaces the engine error message", async () => {
    await expect(
      requestRun(reply(400, { error: "blocked aisle 1,1 is not an open warehouse cell" }), {
        planner: "global",
        seed: 1,
        blocks: [],
      }),
    ).rejects.toThrow("not an open warehouse cell");
  });
});

describe("FaultInjector", () => {
  it("discards an engine response after leaving its recording", async () => {
    const onTrace = vi.fn();
    const view = render(
      <FaultInjector trace={trace} post={reply(200, traceFixture)} onTrace={onTrace} />,
    );
    fill(openCell[0], openCell[1]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Run engine with blocked aisle" }));
      view.unmount();
    });
    expect(onTrace).not.toHaveBeenCalled();
  });

  it("runs the engine with the chosen blocked aisle and hands back the trace", async () => {
    const post = reply(200, traceFixture);
    const onTrace = vi.fn();
    render(<FaultInjector trace={trace} post={post} onTrace={onTrace} />);
    fill(openCell[0], openCell[1]);
    fireEvent.click(screen.getByRole("button", { name: "Run engine with blocked aisle" }));
    await waitFor(() => expect(onTrace).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith("api/run", {
      planner: trace.planner,
      seed: trace.seed,
      blocks: [{ x: openCell[0], y: openCell[1], start: 0, duration: 1 }],
    });
    expect(onTrace.mock.calls[0]![1]).toContain(`blocked aisle ${openCell[0]},${openCell[1]}`);
    expect(onTrace.mock.calls[0]![1]).toContain("ticks 0\u20130");
  });

  it("refuses a wall cell without calling the engine", () => {
    const post = reply(200, traceFixture);
    render(<FaultInjector trace={trace} post={post} onTrace={vi.fn()} />);
    fill(wallCell[0], wallCell[1]);
    fireEvent.click(screen.getByRole("button", { name: "Run engine with blocked aisle" }));
    expect(screen.getByRole("alert").textContent).toContain("shelf");
    expect(post).not.toHaveBeenCalled();
  });

  it("explains when the engine API is not available", async () => {
    render(
      <FaultInjector
        trace={trace}
        post={reply(503, { error: "Engine not built. Run node tools/demo.mjs first." })}
        onTrace={vi.fn()}
      />,
    );
    fill(openCell[0], openCell[1]);
    fireEvent.click(screen.getByRole("button", { name: "Run engine with blocked aisle" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Engine not built");
  });
});
