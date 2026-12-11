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
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Warehouse replay</p>
            <h2 id="sim-title">
              {trace.planner === "local" ? "Local repair" : "Global replanning"}
            </h2>
          </div>
          <span className="chip">Simulated · seed {trace.seed}</span>
        </div>
        <p className="caption">
          {frame.robots.length} robots · {trace.width} × {trace.height} cells · dashed lines point
          to goals, not planned routes
        </p>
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
    <label className="toolbar run-picker">
      <span className="caption">Compare a run</span>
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
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt((value) => value + 1);
  const library = useLibrary(fetcher, attempt);
  const [selected, setSelected] = useState<string | null>(null);
  const entries = library.status === "ready" ? library.value.manifest.traces : [];
  const active = entries.find((entry) => entry.id === selected) ?? entries[0] ?? null;
  const trace = useTrace(fetcher, active?.file ?? null, attempt);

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
        {active && <TracePicker entries={entries} selected={active.id} onSelect={setSelected} />}
      </header>
      <section className="intro" aria-labelledby="intro-title">
        <div>
          <p className="eyebrow">Autonomous systems / trace lab</p>
          <h2 id="intro-title">Watch a warehouse respond to failure.</h2>
          <p>
            Compare local repair with global replanning. Follow each robot, inspect seeded
            disruptions, and see the cost of keeping a fleet moving.
          </p>
        </div>
        <div className="intro-note">
          <span className="chip">C++ engine / browser replay</span>
          <p>
            Recorded grid simulations. Playback controls change the view; failures are seeded by the
            native engine before playback.
          </p>
        </div>
      </section>
      {library.status === "loading" && <LoadingView />}
      {library.status === "empty" && <EmptyView onRetry={retry} />}
      {library.status === "error" && <ErrorView message={library.message} onRetry={retry} />}
      {library.status === "ready" && (
        <>
          <div className="layout">
            {trace.status === "loading" && <LoadingView />}
            {trace.status === "empty" && <EmptyView onRetry={retry} />}
            {trace.status === "error" && <ErrorView message={trace.message} onRetry={retry} />}
            {trace.status === "ready" && <Player key={active?.id} trace={trace.value} />}
          </div>
          {library.value.benchError !== null && (
            <div className="panel" role="status">
              <p className="caption">Benchmark unavailable: {library.value.benchError}</p>
              <button type="button" className="button" onClick={retry}>
                Retry benchmark
              </button>
            </div>
          )}
          <BenchmarkPanel bench={library.value.bench} loading={library.value.benchLoading} />
        </>
      )}
    </main>
  );
}
