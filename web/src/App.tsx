import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Fetcher, Trace, TraceEntry } from "./data";
import { BenchmarkPanel } from "./components/BenchmarkPanel";
import { Controls } from "./components/Controls";
import { GridCanvas } from "./components/GridCanvas";
import { Legend } from "./components/Legend";
import { MetricsPanel } from "./components/MetricsPanel";
import { ProgressChart } from "./components/ProgressChart";
import { EmptyView, ErrorView, LoadingView } from "./components/StatusViews";
import { playbackActionFromKey } from "./keyboard";
import type { Theme } from "./palette";
import { initialPlayback, playbackReducer } from "./playback";
import { buildUrlSearch, parseUrlState } from "./urlState";
import { useLibrary, useTrace } from "./useSimulationData";

const FRAME_MS = 160;

interface PlayerProps {
  trace: Trace;
  theme: Theme;
  initialTick: number;
  initialSpeed: number;
  onSync: (tick: number, speed: number) => void;
}

function Player({ trace, theme, initialTick, initialSpeed, onSync }: PlayerProps) {
  const [playback, dispatch] = useReducer(playbackReducer, {
    ...initialPlayback,
    tick: Math.min(Math.max(initialTick, 0), Math.max(trace.frames.length - 1, 0)),
    lastTick: Math.max(trace.frames.length - 1, 0),
    speed: initialSpeed,
  });

  useEffect(() => {
    dispatch({
      type: "load",
      lastTick: trace.frames.length - 1,
      initialTick,
      initialSpeed,
    });
  }, [trace, initialTick, initialSpeed]);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = playbackActionFromKey(event);
      if (action === null) {
        return;
      }
      event.preventDefault();
      dispatch(action);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!playback.playing) {
      onSync(playback.tick, playback.speed);
    }
  }, [playback.playing, playback.tick, playback.speed, onSync]);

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
          <span className="chip simulated">Simulated · seed {trace.seed}</span>
        </div>
        <p className="caption">
          {frame.robots.length} robots · {trace.width} × {trace.height} cells · dashed lines point
          to goals, not planned routes
        </p>
        <GridCanvas trace={trace} frame={frame} theme={theme} />
        <Controls state={playback} dispatch={dispatch} failures={trace.failures} />
        <Legend theme={theme} />
      </section>
      <MetricsPanel
        trace={trace}
        frame={frame}
        onSeek={(tick) => dispatch({ type: "seek", tick })}
      />
      <div className="layout-full">
        <ProgressChart trace={trace} tick={playback.tick} theme={theme} />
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
      <select
        aria-label="Compare a run"
        value={selected}
        onChange={(event) => onSelect(event.target.value)}
      >
        {entries.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.planner === "local" ? "Local repair" : "Global replanning"} · seed {entry.seed}
          </option>
        ))}
      </select>
    </label>
  );
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="button theme-toggle"
      aria-pressed={theme === "light"}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      onClick={onToggle}
    >
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}

function replaceUrlQuery(search: string) {
  const next = `${window.location.pathname}${search}${window.location.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) {
    window.history.replaceState(null, "", next);
  }
}

export function App({ fetcher, initialSearch }: { fetcher: Fetcher; initialSearch?: string }) {
  const initialRef = useRef(parseUrlState(initialSearch ?? window.location.search));
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt((value) => value + 1);
  const library = useLibrary(fetcher, attempt);
  const [theme, setTheme] = useState<Theme>(initialRef.current.theme ?? "dark");
  const [selected, setSelected] = useState<string | null>(initialRef.current.run);
  const [playerInit, setPlayerInit] = useState({
    tick: initialRef.current.tick ?? 0,
    speed: initialRef.current.speed ?? initialPlayback.speed,
  });
  const [syncedPlayback, setSyncedPlayback] = useState({
    tick: initialRef.current.tick ?? 0,
    speed: initialRef.current.speed ?? initialPlayback.speed,
  });

  const entries = library.status === "ready" ? library.value.manifest.traces : [];
  const active = entries.find((entry) => entry.id === selected) ?? entries[0] ?? null;
  const trace = useTrace(fetcher, active?.file ?? null, attempt);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const search = buildUrlSearch(
      {
        run: active?.id ?? selected,
        tick: syncedPlayback.tick,
        speed: syncedPlayback.speed,
        theme,
      },
      window.location.search,
    );
    replaceUrlQuery(search);
  }, [active?.id, selected, syncedPlayback.tick, syncedPlayback.speed, theme]);

  const handleSelectRun = useCallback((id: string) => {
    setSelected(id);
    setPlayerInit((current) => ({ tick: 0, speed: current.speed }));
    setSyncedPlayback((current) => ({ tick: 0, speed: current.speed }));
  }, []);

  const handleSyncPlayback = useCallback((tick: number, speed: number) => {
    setSyncedPlayback((current) =>
      current.tick === tick && current.speed === speed ? current : { tick, speed },
    );
  }, []);

  return (
    <main className="app">
      <a className="skip-link" href="#simulation-main">
        Skip to simulation
      </a>
      <header className="header">
        <div className="brand">
          <div className="logo" aria-hidden="true">
            FS
          </div>
          <div>
            <h1>FleetSim</h1>
            <p>Failure-aware warehouse robot fleet simulation</p>
          </div>
        </div>
        <div className="header-actions">
          {active && (
            <TracePicker entries={entries} selected={active.id} onSelect={handleSelectRun} />
          )}
          <ThemeToggle
            theme={theme}
            onToggle={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
          />
        </div>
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
      <div id="simulation-main">
        {library.status === "loading" && <LoadingView />}
        {library.status === "empty" && <EmptyView onRetry={retry} />}
        {library.status === "error" && <ErrorView message={library.message} onRetry={retry} />}
        {library.status === "ready" && (
          <div className="dashboard-sections">
            <div className="layout">
              {trace.status === "loading" && <LoadingView />}
              {trace.status === "empty" && <EmptyView onRetry={retry} />}
              {trace.status === "error" && <ErrorView message={trace.message} onRetry={retry} />}
              {trace.status === "ready" && (
                <Player
                  key={active?.id}
                  trace={trace.value}
                  theme={theme}
                  initialTick={playerInit.tick}
                  initialSpeed={playerInit.speed}
                  onSync={handleSyncPlayback}
                />
              )}
            </div>
            {library.value.benchError !== null && (
              <div className="panel bench-warning" role="status">
                <p className="caption">Benchmark unavailable: {library.value.benchError}</p>
                <button type="button" className="button" onClick={retry}>
                  Retry benchmark
                </button>
              </div>
            )}
            <BenchmarkPanel bench={library.value.bench} loading={library.value.benchLoading} />
          </div>
        )}
      </div>
    </main>
  );
}
