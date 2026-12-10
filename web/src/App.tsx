import { useEffect, useReducer, useState } from "react";
import type { Fetcher, Trace, TraceEntry } from "./data";
import { BenchmarkPanel } from "./components/BenchmarkPanel";
import { Controls } from "./components/Controls";
import { GridCanvas } from "./components/GridCanvas";
import { Legend } from "./components/Legend";
import { MetricsPanel } from "./components/MetricsPanel";
import { ProgressChart } from "./components/ProgressChart";
import { EmptyView, ErrorView, LoadingView } from "./components/StatusViews";
import { initialPlayback, playbackReducer } from "./playback";
import { useLibrary, useTrace } from "./useSimulationData";

const FRAME_MS = 160;

function Player({ trace }: { trace: Trace }) {
  const [playback, dispatch] = useReducer(playbackReducer, initialPlayback);
  useEffect(() => {
    dispatch({ type: "load", lastTick: trace.frames.length - 1 });
  }, [trace]);
  useEffect(() => {
    if (!playback.playing) {
      return;
    }
    const handle = window.setInterval(
      () => dispatch({ type: "advance" }),
      FRAME_MS / playback.speed,
    );
    return () => window.clearInterval(handle);
  }, [playback.playing, playback.speed]);
  const frame = trace.frames[playback.tick] ?? trace.frames[0];
  if (frame === undefined) {
    return null;
  }
  return (
    <>
      <section className="panel" aria-labelledby="sim-title">
        <h2 id="sim-title">
          Live grid · {trace.planner === "local" ? "local repair" : "global replanning"} · seed{" "}
          {trace.seed}
        </h2>
        <GridCanvas trace={trace} frame={frame} />
        <Controls state={playback} dispatch={dispatch} />
        <Legend />
      </section>
      <MetricsPanel trace={trace} frame={frame} />
      <div style={{ gridColumn: "1 / -1" }}>
        <ProgressChart trace={trace} tick={playback.tick} />
      </div>
    </>
  );
}

function TracePicker({
  entries,
  selected,
  onSelect,
}: {
  entries: TraceEntry[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <label className="toolbar">
      <span className="caption">Run</span>
      <select value={selected} onChange={(event) => onSelect(event.target.value)}>
        {entries.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.planner === "local" ? "Local repair" : "Global replanning"} · seed {entry.seed}
          </option>
        ))}
      </select>
    </label>
  );
}

export function App({ fetcher }: { fetcher: Fetcher }) {
  const library = useLibrary(fetcher);
  const [selected, setSelected] = useState<string | null>(null);
  const entries = library.status === "ready" ? library.value.manifest.traces : [];
  const active = entries.find((entry) => entry.id === selected) ?? entries[0] ?? null;
  const trace = useTrace(fetcher, active?.file ?? null);

  return (
    <main className="app">
      <header className="header">
        <div className="logo" aria-hidden="true">
          FS
        </div>
        <div>
          <h1>FleetSim</h1>
          <p>Failure-aware warehouse robot fleet simulation</p>
        </div>
        <span className="chip">grid simulation, not physics</span>
        {active && <TracePicker entries={entries} selected={active.id} onSelect={setSelected} />}
      </header>
      {library.status === "loading" && <LoadingView />}
      {library.status === "empty" && <EmptyView />}
      {library.status === "error" && <ErrorView message={library.message} />}
      {library.status === "ready" && (
        <>
          <div className="layout">
            {trace.status === "loading" && <LoadingView />}
            {trace.status === "empty" && <EmptyView />}
            {trace.status === "error" && <ErrorView message={trace.message} />}
            {trace.status === "ready" && <Player key={active?.id} trace={trace.value} />}
          </div>
          <BenchmarkPanel bench={library.value.bench} />
        </>
      )}
    </main>
  );
}
