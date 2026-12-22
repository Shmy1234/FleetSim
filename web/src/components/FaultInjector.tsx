import { useState, type FormEvent } from "react";
import { DataError, parseTrace, type Trace } from "../data";

export interface RunRequest {
  planner: string;
  seed: number;
  blocks: { x: number; y: number; start: number; duration: number }[];
}

export type Poster = (url: string, body: RunRequest) => Promise<Response>;

export const postJson: Poster = (url, body) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

async function errorText(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === "string") return body.error;
  } catch {
    return `Engine API returned ${response.status}. Start it with node tools/demo.mjs.`;
  }
  return `Engine API returned ${response.status}`;
}

export async function requestRun(post: Poster, request: RunRequest): Promise<Trace> {
  const response = await post("api/run", request);
  if (!response.ok) throw new DataError(await errorText(response));
  return parseTrace(await response.json());
}

type Status = { kind: "idle" } | { kind: "running" } | { kind: "error"; message: string };

function NumberField(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="fault-field">
      <span>{props.label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={props.min}
        max={props.max}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function FaultInjector({
  trace,
  post = postJson,
  onTrace,
}: {
  trace: Trace;
  post?: Poster;
  onTrace: (trace: Trace, label: string) => void;
}) {
  const [cell, setCell] = useState({ x: 0, y: 7 });
  const lastTick = trace.frames.at(-1)?.tick ?? 0;
  const [start, setStart] = useState(Math.floor(lastTick / 10));
  const [duration, setDuration] = useState(Math.max(1, Math.floor(lastTick / 4)));
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const validate = (): string | null => {
    if (cell.x < 0 || cell.y < 0 || cell.x >= trace.width || cell.y >= trace.height)
      return `Cell must be inside the ${trace.width} × ${trace.height} grid.`;
    if (trace.walls.some((wall) => wall[0] === cell.x && wall[1] === cell.y))
      return `Cell ${cell.x},${cell.y} is a shelf. Choose an aisle cell.`;
    if (start < 0 || start >= lastTick) return `Start must be between 0 and ${lastTick - 1}.`;
    if (duration < 1 || duration > lastTick) return `Duration must be 1 to ${lastTick} ticks.`;
    return null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const form = event.currentTarget;
    const problem = validate();
    if (problem) return setStatus({ kind: "error", message: problem });
    setStatus({ kind: "running" });
    try {
      const block = { x: cell.x, y: cell.y, start, duration };
      const result = await requestRun(post, {
        planner: trace.planner,
        seed: trace.seed,
        blocks: [block],
      });
      if (!form.isConnected) return;
      setStatus({ kind: "idle" });
      onTrace(
        result,
        `Engine run · ${trace.planner} · seed ${trace.seed} · blocked aisle ${block.x},${block.y} · simulation steps (ticks ${start}–${start + duration - 1}) · blocked frames ${start + 1}–${Math.min(lastTick, start + duration)}`,
      );
    } catch (error) {
      if (!form.isConnected) return;
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "Run failed" });
    }
  };

  return (
    <section className="panel fault-injector" aria-labelledby="fault-title">
      <div className="panel-heading">
        <h2 id="fault-title">Inject a blocked aisle</h2>
        <span className="eyebrow">Runs the C++ engine</span>
      </div>
      <p className="caption">
        Each simulation adds one closure to the selected recording's seeded scenario. Start the
        local server with node start.mjs in the ZIP or node tools/demo.mjs from source.
      </p>
      <form className="fault-form" noValidate onSubmit={(event) => void submit(event)}>
        <NumberField
          label="Aisle X"
          value={cell.x}
          min={0}
          max={trace.width - 1}
          onChange={(x) => setCell({ ...cell, x })}
        />
        <NumberField
          label="Aisle Y"
          value={cell.y}
          min={0}
          max={trace.height - 1}
          onChange={(y) => setCell({ ...cell, y })}
        />
        <NumberField
          label="Start tick"
          value={start}
          min={0}
          max={lastTick - 1}
          onChange={setStart}
        />
        <NumberField
          label="Duration (ticks)"
          value={duration}
          min={1}
          max={lastTick}
          onChange={setDuration}
        />
        <button className="button primary" type="submit" disabled={status.kind === "running"}>
          Run engine with blocked aisle
        </button>
      </form>
      <p className="caption" aria-live="polite">
        {status.kind === "running" ? "Running the engine…" : ""}
      </p>
      {status.kind === "error" && (
        <p role="alert" className="collision-note">
          {status.message}
        </p>
      )}
    </section>
  );
}
