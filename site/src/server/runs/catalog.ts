import { eq } from "drizzle-orm";
import { getDb, schema } from "../db";
import { normalizeTrace, type RawTrace, type Trace } from "@/lib/runs";

export async function loadTrace(runId: string): Promise<Trace | null> {
  const rows = await getDb().select({ trace: schema.runs.trace }).from(schema.runs).where(eq(schema.runs.id, runId)).limit(1);
  const row = rows[0];
  return row ? normalizeTrace(row.trace as RawTrace) : null;
}
