import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Trace } from "../data";
import { playbackActionFromKey } from "../keyboard";
import { initialPlayback, playbackReducer } from "../playback";
import { recordedBlockage } from "../recordedBlockage";
import { useReducedMotion, useReplayClock } from "../useReplayMotion";
import { BlockageReplay } from "./BlockageReplay";
import { Controls } from "./Controls";
import { InjectedReplay } from "./ReplaySource";
import { Legend } from "./Legend";
import { MetricsPanel } from "./MetricsPanel";
import { ProgressChart } from "./ProgressChart";
import { RobotInspector, WarehouseStage } from "./WarehouseStage";

interface ReplayProps {
  injected?: boolean;
  trace: Trace;
  initialTick: number;
  initialSpeed: number;
  onSync: (tick: number, speed: number) => void;
}

function useReplay({ trace, initialTick, initialSpeed, onSync }: ReplayProps) {
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [playback, dispatch] = useReducer(playbackReducer, initialPlayback, (state) =>
    playbackReducer(state, {
      type: "load",
      lastTick: trace.frames.length - 1,
      initialTick,
      initialSpeed,
    }),
  );

  const inView = useReplayClock(stage, playback, dispatch);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = playbackActionFromKey(event);
      if (action === null || !inView.current) return;
      event.preventDefault();
      dispatch(action);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inView]);

  useEffect(() => {
    if (!playback.playing) onSync(playback.tick, playback.speed);
  }, [playback.playing, playback.tick, playback.speed, onSync]);

  return { playback, dispatch, reduced, stage };
}

export function Replay(props: ReplayProps) {
  const { trace } = props;
  const { playback, dispatch, reduced, stage } = useReplay(props);
  const [selected, setSelected] = useState<number | null>(null);
  const [selectedFailure, setSelectedFailure] = useState<number | null>(null);
  const blockage = useMemo(() => recordedBlockage(trace), [trace]);
  const frame = trace.frames[playback.tick] ?? trace.frames[0];
  if (!frame) return null;

  const seekFailure = (tick: number, index: number) => {
    setSelectedFailure(index);
    dispatch({ type: "seek", tick });
  };

  return (
    <InjectedReplay.Provider value={props.injected ?? false}>
      <section ref={stage} className="panel stage-panel" aria-labelledby="sim-title">
        <div className="panel-heading stage-heading">
          <div>
            <h2 id="sim-title">
              {trace.planner === "local" ? "Local repair" : "Global replanning"}
            </h2>
            <p className="caption stage-meta">
              {props.injected ? "Injected simulation" : "Recorded simulation"} · seed {trace.seed} ·{" "}
              {trace.width} × {trace.height} cells · {frame.robots.length} robots
            </p>
          </div>
          {blockage && (
            <BlockageReplay
              blockage={blockage}
              tick={playback.tick}
              reduced={reduced}
              onShow={() => {
                setSelected(blockage.robot);
                setSelectedFailure(null);
                dispatch(
                  reduced
                    ? { type: "seek", tick: blockage.blocked }
                    : { type: "playExcerpt", start: blockage.before, end: blockage.cleared },
                );
              }}
            />
          )}
        </div>
        <WarehouseStage
          trace={trace}
          frame={frame}
          selection={{ selected, onSelect: setSelected }}
        />
        <Controls
          state={playback}
          dispatch={dispatch}
          failures={trace.failures}
          onFailureSeek={seekFailure}
        />
        <Legend hasTrail={selected !== null} />
      </section>
      <aside className="replay-inspector" aria-label="Replay inspector">
        <MetricsPanel
          trace={trace}
          frame={frame}
          onSeek={seekFailure}
          selectedFailure={selectedFailure}
        />
        <RobotInspector frame={frame} selected={selected} onSelect={setSelected} />
      </aside>
      <div className="layout-full">
        <ProgressChart trace={trace} tick={playback.tick} />
      </div>
    </InjectedReplay.Provider>
  );
}
