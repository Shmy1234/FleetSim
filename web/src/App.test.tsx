import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { benchFixture, manifestFixture, traceFixture } from "./fixtures";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", window.location.pathname);
});

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

const multiTraceFixture = {
  ...traceFixture,
  failures: [
    { kind: "breakdown", start: 0, duration: 1, robot: 0, cell: [0, 0] },
    { kind: "blocked_aisle", start: 1, duration: 2, robot: -1, cell: [2, 1] },
    { kind: "slowed", start: 3, duration: 2, robot: 0, cell: [0, 1] },
  ],
  frames: [
    traceFixture.frames[0],
    traceFixture.frames[1],
    {
      ...traceFixture.frames[1],
      t: 2,
      completed: 1,
      robots: [{ p: [1, 1], m: "to_dropoff", b: 0, s: 0, g: [2, 1] }],
    },
    {
      ...traceFixture.frames[1],
      t: 3,
      completed: 2,
      robots: [{ p: [2, 1], m: "returning", b: 0, s: 1, g: [0, 0] }],
    },
  ],
};

const twoRunManifest = {
  traces: [
    { id: "local-7", planner: "local", seed: 7, file: "trace-local-7.json" },
    { id: "global-7", planner: "global", seed: 7, file: "trace-global-7.json" },
  ],
  bench: "bench.json",
};

function standardFetcher(
  traceData: unknown = traceFixture,
  manifestData: unknown = manifestFixture,
) {
  return async (url: string) => {
    if (url.endsWith("manifest.json")) return json(manifestData);
    if (url.endsWith("bench.json")) return json(benchFixture);
    if (url.endsWith("trace-global-7.json")) {
      return json({ ...(traceData as object), planner: "global" });
    }
    return json(traceData);
  };
}

describe("App", () => {
  it.each([200, 503])("ignores a late %i after returning to the recording", async (status) => {
    const trace = {
      ...traceFixture,
      height: 8,
      frames: Array.from({ length: 401 }, (_, t) => ({ ...traceFixture.frames[0], t })),
    };
    let release!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      release = resolve;
    });
    const post = vi.fn().mockResolvedValueOnce(json(trace)).mockReturnValueOnce(pending);
    vi.stubGlobal("fetch", post);
    try {
      render(<App fetcher={standardFetcher(trace)} />);
      const run = await screen.findByText("Run engine with blocked aisle");
      fireEvent.click(run);
      const back = await screen.findByText("Back to recorded run");
      fireEvent.change(screen.getByLabelText("Start tick"), { target: { value: "44" } });
      fireEvent.click(run);
      expect(JSON.parse(post.mock.calls[1]![1].body).blocks[0].start).toBe(44);
      fireEvent.click(back);
      await act(async () => {
        release(
          status === 200 ? json(trace) : new Response('{"error":"late failure"}', { status }),
        );
        await pending;
      });
      expect(screen.queryByText("Back to recorded run")).toBeNull();
      expect(screen.queryByText("late failure")).toBeNull();
      expect(screen.getByText("Recorded replay")).toBeTruthy();
      post.mockResolvedValueOnce(json(trace));
      fireEvent.click(screen.getByText("Run engine with blocked aisle"));
      await screen.findByText("Back to recorded run");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("leaves the injected replay when another recorded planner is selected", async () => {
    vi.stubGlobal("fetch", async () => json(multiTraceFixture));
    try {
      render(<App fetcher={standardFetcher(multiTraceFixture, twoRunManifest)} />);
      const y = await screen.findByLabelText("Aisle Y");
      fireEvent.change(y, { target: { value: "1" } });
      fireEvent.click(screen.getByRole("button", { name: "Run engine with blocked aisle" }));
      await screen.findByText("Back to recorded run");
      fireEvent.change(screen.getByLabelText("Compare a run"), { target: { value: "global-7" } });
      await screen.findByRole("button", { name: "Play" });
      expect(screen.queryByText("Back to recorded run")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("shows the loading state first", () => {
    render(<App fetcher={() => new Promise(() => undefined)} />);
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("shows the empty state when no data has been generated", async () => {
    render(<App fetcher={async () => new Response("", { status: 404 })} />);
    await waitFor(() => expect(screen.getByText("No simulation data yet")).toBeTruthy());
  });

  it("recovers from an empty manifest when data appears on retry", async () => {
    let empty = true;
    const fetcher = async (url: string) => {
      if (empty) return json({ traces: [], bench: null });
      return standardFetcher()(url);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByText("No simulation data yet")).toBeTruthy());
    empty = false;
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
  });

  it("shows an error state for a failing server and corrupt JSON and recovers on retry", async () => {
    let corrupt = true;
    const fetcher = async (url: string) => {
      if (corrupt) return new Response("{not-json", { status: 200 });
      return standardFetcher()(url);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.getByText(/not valid JSON/)).toBeTruthy();
    corrupt = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
  });

  it("recovers from a corrupt trace file on retry", async () => {
    let badTrace = true;
    const fetcher = async (url: string) => {
      if (url.endsWith("manifest.json")) return json(manifestFixture);
      if (url.endsWith("bench.json")) return json(benchFixture);
      if (badTrace) return new Response("{corrupt", { status: 200 });
      return json(traceFixture);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    badTrace = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
  });

  it("shows an error state for a failing server", async () => {
    render(<App fetcher={async () => new Response("", { status: 500 })} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  });

  it("renders the player, metrics and benchmark table", async () => {
    render(<App fetcher={standardFetcher()} />);
    await waitFor(() => expect(screen.getByText("Replay metrics")).toBeTruthy());
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
    expect(screen.getByText(/Planner comparison/)).toBeTruthy();
    expect(screen.getByRole("img", { name: /Tick 0: 1 robots/ })).toBeTruthy();
  });

  it("keeps the replay usable when the optional benchmark fails", async () => {
    const fetcher = async (url: string) => {
      if (url.endsWith("manifest.json")) return json(manifestFixture);
      if (url.endsWith("bench.json")) return new Response("", { status: 500 });
      return json(traceFixture);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
    expect(screen.getByText(/Benchmark unavailable/)).toBeTruthy();
  });

  it("retries a failed load without reloading the browser", async () => {
    let failing = true;
    const fetcher = async (url: string) => {
      if (failing) return new Response("", { status: 503 });
      return standardFetcher()(url);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
  });

  it("steps through the replay with bounded controls and restarts at the end", async () => {
    render(<App fetcher={standardFetcher()} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Step back" }).disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByRole("img", { name: /Tick 1:/ })).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Step forward" }).disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "Replay" }));
    expect(screen.getByRole("img", { name: /Tick 0:/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
  });

  it("supports keyboard shortcuts for play, step, and boundary jumps", async () => {
    render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByRole("img", { name: /Tick 1:/ })).toBeTruthy();

    fireEvent.keyDown(window, { key: "End" });
    expect(screen.getByRole("img", { name: /Tick 3:/ })).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByRole("img", { name: /Tick 2:/ })).toBeTruthy();

    fireEvent.keyDown(window, { key: "Home" });
    expect(screen.getByRole("img", { name: /Tick 0:/ })).toBeTruthy();

    fireEvent.keyDown(window, { key: " ", code: "Space" });
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();

    fireEvent.keyDown(window, { key: " ", code: "Space" });
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
  });

  it("ignores keyboard shortcuts when focused on a select control", async () => {
    render(<App fetcher={standardFetcher(multiTraceFixture, twoRunManifest)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
    const select = screen.getByLabelText("Compare a run");
    fireEvent.keyDown(select, { key: "ArrowRight" });
    expect(screen.getByRole("img", { name: /Tick 0:/ })).toBeTruthy();
  });

  it("restores run, clamped tick, and speed from a legacy deep link", async () => {
    render(
      <App
        fetcher={standardFetcher(multiTraceFixture, twoRunManifest)}
        initialSearch="?run=global-7&tick=2&speed=16&theme=light"
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Global replanning" })).toBeTruthy(),
    );
    expect(window.location.search).not.toContain("theme=");
    expect(screen.getByRole("img", { name: /Tick 2:/ })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "16 times playback speed" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("jumps to failures from both scrubber timeline markers and the failure schedule", async () => {
    render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());

    const marker = screen.getByRole("button", {
      name: /Jump to slowed robot failure at tick 3/,
    });
    fireEvent.click(marker);
    expect(screen.getByRole("img", { name: /Tick 3:/ })).toBeTruthy();

    const scheduleButton = screen.getByRole("button", {
      name: "Blocked aisle · cell 2,1 Ended t1–3ticks 1 to 3. Jump to tick 1",
    });
    fireEvent.click(scheduleButton);
    expect(screen.getByRole("img", { name: /Tick 1:/ })).toBeTruthy();
    expect(screen.getByText("Ended")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(scheduleButton.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Scheduled")).toBeTruthy();
  });

  it("shows the selected failure in the event inspector side pane", async () => {
    render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
    const inspector = screen.getByRole("complementary", { name: "Replay inspector" });
    expect(inspector.textContent).toContain("Breakdown · robot 0Active at tick 0");

    fireEvent.click(screen.getByRole("button", { name: /Jump to slowed robot failure at tick 3/ }));
    expect(inspector.textContent).toContain("Slowed robot · robot");
    expect(inspector.textContent).toContain("at tick 3");
  });

  it("renders responsive layout classes and accessibility attributes", async () => {
    const { container } = render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());

    expect(screen.getByRole("link", { name: "Skip to simulation" }).getAttribute("href")).toBe(
      "#simulation-main",
    );
    expect(screen.getByRole("button", { name: "Play" }).getAttribute("aria-keyshortcuts")).toBe(
      "Space",
    );
    expect(
      screen.getByRole("button", { name: "Step back" }).getAttribute("aria-keyshortcuts"),
    ).toBe("ArrowLeft");
    expect(
      screen.getByRole("button", { name: "Step forward" }).getAttribute("aria-keyshortcuts"),
    ).toBe("ArrowRight");
    expect(
      screen.getByRole("slider", { name: "Simulation tick" }).getAttribute("aria-valuetext"),
    ).toBe("Tick 0 of 3");
    expect(screen.getByRole("group", { name: "Failure timeline markers" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Planner comparison table" }).tabIndex).toBe(0);

    expect(screen.getByRole("complementary", { name: "Replay inspector" })).toBeTruthy();
    expect(container.querySelector(".scrubber-wrap")).not.toBeNull();
    expect(container.querySelector(".failure-markers")).not.toBeNull();
    expect(container.querySelector(".speed-group")).not.toBeNull();
    expect(container.querySelector(".table-scroll")).not.toBeNull();
    expect(container.querySelector(".comparison-table")).not.toBeNull();
    expect(container.querySelector(".layout-full")).not.toBeNull();
  });

  it("zooms and fits the warehouse stage and shows the pan hint while zoomed", async () => {
    render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());

    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    expect(zoomOut.getAttribute("aria-disabled")).toBe("true");
    expect(screen.queryByText(/Scroll the map/)).toBeNull();

    fireEvent.click(zoomIn);
    expect(screen.getByRole("button", { name: /Fit 150%/ })).toBeTruthy();
    expect(screen.getByText(/Scroll the map/)).toBeTruthy();

    fireEvent.click(zoomIn);
    expect(screen.getByRole("button", { name: /Fit 200%/ })).toBeTruthy();
    expect(zoomIn.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: /Fit 200%/ }));
    expect(screen.getByRole("button", { name: /Fit 100%/ })).toBeTruthy();
    expect(screen.queryByText(/Scroll the map/)).toBeNull();
  });

  it("inspects robots via both the dropdown and accessible robot table", async () => {
    const { container } = render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());

    fireEvent.change(screen.getByLabelText("Inspect robot"), { target: { value: "0" } });
    const details = container.querySelector(".robot-details");
    expect(details?.textContent).toContain("Status");
    expect(details?.textContent).toContain("0, 0");

    fireEvent.click(screen.getByText(/Robot table/));
    const rowButton = screen.getByRole("button", { name: "Robot 0" });
    expect(rowButton.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(rowButton);
    expect(screen.getByText(/Select a robot to see its recorded position/)).toBeTruthy();
  });

  it("resets playback and renders workspace navigation and methodology", async () => {
    render(<App fetcher={standardFetcher(multiTraceFixture)} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());

    fireEvent.click(screen.getByRole("button", { name: "Step forward" }));
    expect(screen.getByRole("img", { name: /Tick 1:/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset playback" }));
    expect(screen.getByRole("img", { name: /Tick 0:/ })).toBeTruthy();

    expect(screen.getByRole("navigation", { name: "Workspace" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Methodology" })).toBeTruthy();
  });
});

describe("Replay data availability", () => {
  it("starts the replay while an optional benchmark is still loading", async () => {
    const fetcher = async (url: string): Promise<Response> => {
      if (url.endsWith("manifest.json")) return json(manifestFixture);
      if (url.endsWith("bench.json")) return new Promise(() => undefined);
      return json(traceFixture);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
  });
});
