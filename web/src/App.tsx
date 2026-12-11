import { useCallback, useEffect, useRef, useState } from "react";
import type { Fetcher, TraceEntry } from "./data";
import { BenchmarkPanel } from "./components/BenchmarkPanel";
import { Replay } from "./components/Replay";
import { EmptyView, ErrorView, LoadingView } from "./components/StatusViews";
import type { Theme } from "./palette";
import { initialPlayback } from "./playback";
import { buildUrlSearch, parseUrlState } from "./urlState";
import { useLibrary, useTrace } from "./useSimulationData";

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
    <label className="run-picker">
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

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const light = theme === "light";
  return (
    <button
      type="button"
      className="button theme-toggle"
      aria-pressed={light}
      aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
      onClick={onToggle}
    >
      <span className={light ? "theme-icon moon" : "theme-icon sun"} aria-hidden="true" />
      {light ? "Dark theme" : "Light theme"}
    </button>
  );
}

function useSystemTheme(): Theme {
  const query = "(prefers-color-scheme: light)";
  const [theme, setTheme] = useState<Theme>(() =>
    window.matchMedia?.(query).matches ? "light" : "dark",
  );
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const update = () => setTheme(media.matches ? "light" : "dark");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return theme;
}

function replaceUrlQuery(search: string) {
  const { pathname, hash, search: current } = window.location;
  if (search !== current) window.history.replaceState(null, "", `${pathname}${search}${hash}`);
}

function Methods() {
  return (
    <section id="methodology" className="methods" aria-labelledby="methods-title" tabIndex={-1}>
      <h2 id="methods-title">Methodology</h2>
      <div>
        <p>
          The C++ engine seeds tasks and failures, records discrete grid steps, and checks for cell
          and edge collisions independently of the planner. A wait-cycle detector records deadlocks.
        </p>
        <p>
          Paired native runs use the same seeds for both planners. Replay counters are simulated.
          Wall time, when available, is measured by the native runner.
        </p>
        <p>
          Generate traces locally with <code>node tools/demo.mjs</code>.
        </p>
      </div>
    </section>
  );
}

export function App({ fetcher, initialSearch }: { fetcher: Fetcher; initialSearch?: string }) {
  const initial = useRef(parseUrlState(initialSearch ?? window.location.search)).current;
  const [attempt, setAttempt] = useState(0);
  const targetRef = useRef<HTMLElement>(null);
  const retry = () => {
    targetRef.current?.focus();
    setAttempt((value) => value + 1);
  };
  const library = useLibrary(fetcher, attempt);
  const systemTheme = useSystemTheme();
  const [themeOverride, setThemeOverride] = useState(initial.theme);
  const theme = themeOverride ?? systemTheme;
  const [selected, setSelected] = useState(initial.run);
  const [playerInit, setPlayerInit] = useState({
    tick: initial.tick ?? 0,
    speed: initial.speed ?? initialPlayback.speed,
  });
  const [syncedPlayback, setSyncedPlayback] = useState(playerInit);

  const entries = library.status === "ready" ? library.value.manifest.traces : [];
  const active = entries.find((entry) => entry.id === selected) ?? entries[0] ?? null;
  const trace = useTrace(fetcher, active?.file ?? null, attempt);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    replaceUrlQuery(
      buildUrlSearch(
        { run: active?.id ?? selected, ...syncedPlayback, theme: themeOverride },
        window.location.search,
        true,
      ),
    );
  }, [active?.id, selected, syncedPlayback, themeOverride]);

  const handleSelectRun = (id: string) => {
    setSelected(id);
    setPlayerInit({ tick: 0, speed: syncedPlayback.speed });
    setSyncedPlayback((current) => ({ ...current, tick: 0 }));
  };

  const handleSyncPlayback = useCallback((tick: number, speed: number) => {
    setSyncedPlayback((current) =>
      current.tick === tick && current.speed === speed ? current : { tick, speed },
    );
  }, []);

  return (
    <div className="app">
      <a className="skip-link" href="#simulation-main">
        Skip to simulation
      </a>
      <header className="header">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span>FleetSim</span>
        </div>
        <nav aria-label="Workspace" className="workspace-nav">
          <a href="#simulation-main">Replay</a>
          {library.status === "ready" && <a href="#comparison">Comparison</a>}
          <a href="#methodology">Methodology</a>
        </nav>
        <div className="header-actions">
          <ThemeToggle
            theme={theme}
            onToggle={() => setThemeOverride(theme === "dark" ? "light" : "dark")}
          />
        </div>
      </header>
      <main>
        <section className="intro" aria-labelledby="intro-title">
          <div>
            <p className="eyebrow replay-label">Recorded simulation</p>
            <h1 id="intro-title">Warehouse replay</h1>
            <p>
              Follow a robot fleet through seeded disruptions and compare local repair with global
              replanning.
            </p>
          </div>
          {active && (
            <TracePicker entries={entries} selected={active.id} onSelect={handleSelectRun} />
          )}
        </section>
        <section
          id="simulation-main"
          aria-label="Simulation workspace"
          tabIndex={-1}
          ref={targetRef}
        >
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
                  <Replay
                    key={active?.id}
                    trace={trace.value}
                    theme={theme}
                    initialTick={playerInit.tick}
                    initialSpeed={playerInit.speed}
                    onSync={handleSyncPlayback}
                  />
                )}
              </div>
              <div className="comparison-section" id="comparison" tabIndex={-1}>
                {library.value.benchError !== null && (
                  <div className="panel bench-warning">
                    <p className="caption" role="status">
                      Benchmark unavailable: {library.value.benchError}
                    </p>
                    <button type="button" className="button" onClick={retry}>
                      Retry benchmark
                    </button>
                  </div>
                )}
                <BenchmarkPanel bench={library.value.bench} loading={library.value.benchLoading} />
              </div>
            </div>
          )}
        </section>
        <Methods />
      </main>
    </div>
  );
}
