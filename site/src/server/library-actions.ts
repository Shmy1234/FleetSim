"use server";

import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { canMoveFolder, cleanName } from "@/lib/tree";
import { findRun } from "@/lib/runs";
import { ReadOnlyError, requireWriter } from "./auth/session";
import { getDb, schema } from "./db";
import { listFolders } from "./library";
import type { ItemKind } from "./samples";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

async function guarded(work: (ownerId: string) => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const viewer = await requireWriter();
    const result = await work(viewer.id);
    revalidatePath("/app", "layout");
    return result;
  } catch (error) {
    if (error instanceof ReadOnlyError) return { ok: false, error: error.message };
    throw error;
  }
}

async function ownsFolder(ownerId: string, folderId: string | null): Promise<boolean> {
  if (folderId === null) return true;
  const rows = await getDb().select({ id: schema.folders.id }).from(schema.folders).where(and(eq(schema.folders.id, folderId), eq(schema.folders.ownerId, ownerId))).limit(1);
  return rows.length === 1;
}

export async function createFolder(parentId: string | null, name: string): Promise<ActionResult> {
  return guarded(async (ownerId) => {
    const clean = cleanName(name);
    if (!clean) return { ok: false, error: "Give the folder a name." };
    if (!(await ownsFolder(ownerId, parentId))) return { ok: false, error: "That folder no longer exists." };
    const id = randomUUID();
    await getDb().insert(schema.folders).values({ id, ownerId, parentId, name: clean });
    return { ok: true, id };
  });
}

export async function renameEntry(kind: "folder" | "item", id: string, name: string): Promise<ActionResult> {
  return guarded(async (ownerId) => {
    const clean = cleanName(name);
    if (!clean) return { ok: false, error: "Names cannot be empty." };
    const table = kind === "folder" ? schema.folders : schema.items;
    await getDb().update(table).set({ name: clean, updatedAt: new Date() }).where(and(eq(table.id, id), eq(table.ownerId, ownerId)));
    return { ok: true };
  });
}

export async function moveEntries(folderIds: string[], itemIds: string[], target: string | null): Promise<ActionResult> {
  return guarded(async (ownerId) => {
    if (!(await ownsFolder(ownerId, target))) return { ok: false, error: "That folder no longer exists." };
    const folders = await listFolders(ownerId);
    if (folderIds.some((id) => !canMoveFolder(folders, id, target))) return { ok: false, error: "A folder cannot move inside itself." };
    const db = getDb();
    const now = new Date();
    if (folderIds.length) await db.update(schema.folders).set({ parentId: target, updatedAt: now }).where(and(inArray(schema.folders.id, folderIds), eq(schema.folders.ownerId, ownerId)));
    if (itemIds.length) await db.update(schema.items).set({ folderId: target, updatedAt: now }).where(and(inArray(schema.items.id, itemIds), eq(schema.items.ownerId, ownerId)));
    return { ok: true };
  });
}

export async function setStarred(itemId: string, starred: boolean): Promise<ActionResult> {
  return guarded(async (ownerId) => {
    await getDb().update(schema.items).set({ starred }).where(and(eq(schema.items.id, itemId), eq(schema.items.ownerId, ownerId)));
    return { ok: true };
  });
}

export async function trashEntries(folderIds: string[], itemIds: string[], restore = false): Promise<ActionResult> {
  return guarded(async (ownerId) => {
    const deletedAt = restore ? null : new Date();
    await getDb().transaction(async (tx) => {
      const allFolders = folderIds.length
        ? await tx.select({ id: schema.folders.id, parentId: schema.folders.parentId }).from(schema.folders).where(eq(schema.folders.ownerId, ownerId))
        : [];
      const owned = new Set(allFolders.map((folder) => folder.id));
      const subtree = new Set<string>(folderIds.filter((id) => owned.has(id)));
      let added = true;
      while (added) {
        added = false;
        for (const folder of allFolders) {
          if (folder.parentId && subtree.has(folder.parentId) && !subtree.has(folder.id)) {
            subtree.add(folder.id);
            added = true;
          }
        }
      }
      const targetFolders = [...subtree];
      if (targetFolders.length) {
        await tx.update(schema.folders).set({ deletedAt }).where(and(inArray(schema.folders.id, targetFolders), eq(schema.folders.ownerId, ownerId)));
        await tx.update(schema.items).set({ deletedAt }).where(and(inArray(schema.items.folderId, targetFolders), eq(schema.items.ownerId, ownerId)));
      }
      if (itemIds.length) {
        await tx.update(schema.items).set({ deletedAt }).where(and(inArray(schema.items.id, itemIds), eq(schema.items.ownerId, ownerId)));
      }
    });
    return { ok: true };
  });
}

export async function saveToLibrary(runId: string, kind: ItemKind, name: string, note?: string): Promise<ActionResult> {
  return guarded(async (ownerId) => {
    const run = findRun(runId);
    const clean = cleanName(name);
    if (!run || !clean) return { ok: false, error: "That run is not in the seeded library." };
    const id = randomUUID();
    await getDb().insert(schema.items).values({ id, ownerId, folderId: null, kind, name: clean, runId, note: note ? note.slice(0, 500) : null });
    return { ok: true, id };
  });
}
