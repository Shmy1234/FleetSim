import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { ItemKind } from "./samples";

export type LibraryFolder = { id: string; parentId: string | null; name: string; updatedAt: string };
export type LibraryItem = { id: string; folderId: string | null; kind: ItemKind; name: string; runId: string; note: string | null; starred: boolean; updatedAt: string; openedAt: string | null };

function toFolder(row: typeof schema.folders.$inferSelect): LibraryFolder {
  return { id: row.id, parentId: row.parentId, name: row.name, updatedAt: row.updatedAt.toISOString() };
}

function toItem(row: typeof schema.items.$inferSelect): LibraryItem {
  return { id: row.id, folderId: row.folderId, kind: row.kind as ItemKind, name: row.name, runId: row.runId, note: row.note, starred: row.starred, updatedAt: row.updatedAt.toISOString(), openedAt: row.openedAt?.toISOString() ?? null };
}

export async function listFolders(ownerId: string): Promise<LibraryFolder[]> {
  const rows = await getDb().select().from(schema.folders).where(and(eq(schema.folders.ownerId, ownerId), isNull(schema.folders.deletedAt))).orderBy(schema.folders.name);
  return rows.map(toFolder);
}

export async function listItems(ownerId: string): Promise<LibraryItem[]> {
  const rows = await getDb().select().from(schema.items).where(and(eq(schema.items.ownerId, ownerId), isNull(schema.items.deletedAt))).orderBy(schema.items.name);
  return rows.map(toItem);
}

export async function recentItems(ownerId: string, limit = 6): Promise<LibraryItem[]> {
  const rows = await getDb()
    .select()
    .from(schema.items)
    .where(and(eq(schema.items.ownerId, ownerId), isNull(schema.items.deletedAt)))
    .orderBy(desc(sql`coalesce(${schema.items.openedAt}, ${schema.items.updatedAt})`))
    .limit(limit);
  return rows.map(toItem);
}

export async function markOpened(ownerId: string, runId: string): Promise<void> {
  await getDb().update(schema.items).set({ openedAt: new Date() }).where(and(eq(schema.items.ownerId, ownerId), eq(schema.items.runId, runId), isNull(schema.items.deletedAt)));
}

export async function trashedCount(ownerId: string): Promise<number> {
  const rows = await getDb().select({ id: schema.items.id }).from(schema.items).where(and(eq(schema.items.ownerId, ownerId), isNotNull(schema.items.deletedAt)));
  return rows.length;
}

export function itemHref(item: Pick<LibraryItem, "kind" | "runId">): string {
  if (item.kind === "scenario") return `/app/scenarios/${item.runId}`;
  if (item.kind === "comparison") return `/app/compare/${item.runId}`;
  return `/app/replay/${item.runId}`;
}
