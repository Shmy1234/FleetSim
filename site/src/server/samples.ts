import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "./db";

export type ItemKind = "run" | "scenario" | "comparison";
type Seed = { name: string; kind: ItemKind; runId: string; note?: string; starred?: boolean };
type FolderSeed = { name: string; items: Seed[]; children?: FolderSeed[] };

export const GETTING_STARTED: FolderSeed = {
  name: "Getting started",
  items: [
    { name: "Blocked aisle under local repair", kind: "run", runId: "local-r8-f10-s1", starred: true },
    { name: "Crowded floor, local vs global", kind: "comparison", runId: "local-r12-f5-s1" },
    { name: "Small fleet that stalls on seed 2", kind: "scenario", runId: "local-r4-f0-s2", note: "Four robots, no failures, seed 2. Why do only 5 tasks finish?" },
  ],
};

const GUEST_EXTRA: FolderSeed[] = [
  {
    name: "Failure sweeps",
    items: [
      { name: "8 robots, no failures", kind: "run", runId: "local-r8-f0-s1" },
      { name: "8 robots, 10 failures", kind: "run", runId: "local-r8-f10-s1" },
    ],
    children: [
      {
        name: "12 robots",
        items: [
          { name: "Global replanning at 12 robots", kind: "run", runId: "global-r12-f5-s1" },
          { name: "12 robots, heavy failures", kind: "comparison", runId: "local-r12-f10-s1" },
        ],
      },
    ],
  },
  { name: "Planner questions", items: [{ name: "Which planner recovers faster with 4 robots?", kind: "scenario", runId: "global-r4-f10-s1", note: "Four robots, ten failures, compare planners." }] },
];

async function insertFolder(ownerId: string, seed: FolderSeed, parentId: string | null, at: Date): Promise<void> {
  const db = getDb();
  const id = randomUUID();
  await db.insert(schema.folders).values({ id, ownerId, parentId, name: seed.name, createdAt: at, updatedAt: at });
  if (seed.items.length > 0) {
    await db.insert(schema.items).values(
      seed.items.map((item) => ({ id: randomUUID(), ownerId, folderId: id, kind: item.kind, name: item.name, runId: item.runId, note: item.note ?? null, starred: item.starred ?? false, createdAt: at, updatedAt: at })),
    );
  }
  for (const child of seed.children ?? []) await insertFolder(ownerId, child, id, at);
}

export async function copySamplesTo(ownerId: string, now = new Date()): Promise<void> {
  const existing = await getDb().select({ id: schema.runs.id }).from(schema.runs).where(inArray(schema.runs.id, GETTING_STARTED.items.map((item) => item.runId)));
  if (existing.length < GETTING_STARTED.items.length) return;
  await insertFolder(ownerId, GETTING_STARTED, null, now);
}

export async function resetGuestWorkspace(guestId: string, source: string, now = new Date()): Promise<void> {
  const db = getDb();
  await db.delete(schema.items).where(eq(schema.items.ownerId, guestId));
  await db.delete(schema.folders).where(eq(schema.folders.ownerId, guestId));
  await insertFolder(guestId, GETTING_STARTED, null, now);
  for (const folder of GUEST_EXTRA) await insertFolder(guestId, folder, null, now);
  await db.delete(schema.aiUsage).where(and(eq(schema.aiUsage.subject, "guest")));
  await db.insert(schema.guestResets).values({ source, at: now });
}
