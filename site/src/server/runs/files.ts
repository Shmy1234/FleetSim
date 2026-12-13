import { readFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeTrace, type RawTrace, type Trace } from "@/lib/runs";

export function traceFromFile(runId: string): Trace {
  if (!/^[a-z]+-r\d+-f\d+-s\d+$/.test(runId)) throw new Error(`bad run id ${runId}`);
  const raw = JSON.parse(readFileSync(join(process.cwd(), "data", "runs", `${runId}.json`), "utf8")) as { trace: RawTrace };
  return normalizeTrace(raw.trace);
}
