import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { benchFixture, manifestFixture, traceFixture } from "./fixtures";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", window.location.pathname);
  delete document.documentElement.dataset.theme;
});

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

describe("App", () => {
  it("shows the loading state first", () => {
    render(<App fetcher={() => new Promise(() => undefined)} />);
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("shows the empty state when no data has been generated", async () => {
    render(<App fetcher={async () => new Response("", { status: 404 })} />);
    await waitFor(() => expect(screen.getByText("No simulation data yet")).toBeTruthy());
  });

  it("shows an error state for a failing server", async () => {
    render(<App fetcher={async () => new Response("", { status: 500 })} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  });

  it("renders the player, metrics and benchmark table", async () => {
    const fetcher = async (url: string) => {
      if (url.endsWith("manifest.json")) return json(manifestFixture);
      if (url.endsWith("bench.json")) return json(benchFixture);
      return json(traceFixture);
    };
    render(<App fetcher={fetcher} />);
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
      if (url.endsWith("manifest.json")) return json(manifestFixture);
      if (url.endsWith("bench.json")) return json(benchFixture);
      return json(traceFixture);
    };
    render(<App fetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Play" })).toBeTruthy());
  });

  it("steps through the replay with bounded controls and restarts at the end", async () => {
    const fetcher = async (url: string) => {
      if (url.endsWith("manifest.json")) return json(manifestFixture);
      if (url.endsWith("bench.json")) return json(benchFixture);
      return json(traceFixture);
    };
    render(<App fetcher={fetcher} />);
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
