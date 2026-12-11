import { useEffect, useReducer } from "react";
import type { Trace } from "../data";
import { playbackActionFromKey } from "../keyboard";
import type { Theme } from "../palette";
import { initialPlayback, playbackReducer } from "../playback";
import { Controls } from "./Controls";
import { Legend } from "./Legend";
import { MetricsPanel } from "./MetricsPanel";
import { ProgressChart } from "./ProgressChart";
import { WarehouseStage } from "./WarehouseStage";

const FRAME_MS = 160;

interface ReplayProps {
  trace: Trace;
  theme: Theme;
  initialTick: number;
  initialSpeed: number;
  onSync: (tick: number, speed: number) => void;
}

function useReplay({ trace, initialTick, initialSpeed, onSync }: ReplayProps) {
  const [playback, dispatch] = useReducer(playbackReducer, initialPlayback, (state) =>
    playbackReducer(state, {
      type: "load",
      lastTick: trace.frames.length - 1,
      initialTick,
      initialSpeed,
    }),
  );

  useEffect(() => {
    if (!playback.playing) return;
    const pause = () => {
      if (document.hidden) dispatch({ type: "pause" });
    };
    const handle = window.setInterval(() => {
      if (!document.hidden) dispatch({ type: "advance" });
    }, FRAME_MS / playback.speed);
    document.addEventListener("visibilitychange", pause);
    return () => {
      window.clearInterval(handle);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playback.playing, playback.speed]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = playbackActionFromKey(event);
      if (action === null) return;
      event.preventDefault();
      dispatch(action);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!playback.playing) onSync(playback.tick, playback.speed);
  }, [playback.playing, playback.tick, playback.speed, onSync]);

  return { playback, dispatch };
}

export function Replay(props: ReplayProps) {
  const { trace, theme } = props;
  const { playback, dispatch } = useReplay(props);
  const frame = trace.frames[playback.tick] ?? trace.frames[0];
  if (!frame) return null;

  return (
    <>
      <section className="panel stage-panel" aria-labelledby="sim-title">
        <div className="panel-heading stage-heading">
          <div>
            <h2 id="sim-title">
              {trace.planner === "local" ? "Local repair" : "Global replanning"}
            </h2>
            <p className="caption stage-meta">
              Simulated · seed {trace.seed} · {trace.width} × {trace.height} cells ·{" "}
              {frame.robots.length} robots
            </p>
          </div>
        </div>
        <WarehouseStage trace={trace} frame={frame} theme={theme}>
          <Controls state={playback} dispatch={dispatch} failures={trace.failures} />
          <Legend theme={theme} />
        </WarehouseStage>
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
