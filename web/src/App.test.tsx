import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { benchFixture, manifestFixture, traceFixture } from "./fixtures";

afterEach(cleanup);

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
    await waitFor(() => expect(screen.getByText("Live metrics")).toBeTruthy());
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
    expect(screen.getByText(/Planner comparison/)).toBeTruthy();
    expect(screen.getByRole("img", { name: /Tick 0: 1 robots/ })).toBeTruthy();
  });
});
