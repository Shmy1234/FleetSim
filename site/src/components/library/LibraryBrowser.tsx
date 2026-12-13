"use client";

import { Boxes, ChevronRight, Folder, FolderPlus, GitCompare, LayoutGrid, List, Pencil, Play, Star, Trash2, FolderInput } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type MouseEvent } from "react";
import { breadcrumbs, canMoveFolder } from "@/lib/tree";
import { useStored } from "@/lib/useStored";
import type { LibraryFolder, LibraryItem } from "@/server/library";
import { createFolder, moveEntries, renameEntry, setStarred, trashEntries, type ActionResult } from "@/server/library-actions";

type View = "all" | "starred" | "recent";
type Entry = { type: "folder"; folder: LibraryFolder } | { type: "item"; item: LibraryItem };
type Toast = { text: string; undo?: () => void };

const kindIcon = { run: Play, scenario: Boxes, comparison: GitCompare } as const;
const kindLabel = { run: "Replay", scenario: "Scenario", comparison: "Comparison" } as const;

function hrefFor(item: LibraryItem): string {
  return item.kind === "scenario" ? `/app/scenarios/${item.runId}` : item.kind === "comparison" ? `/app/compare/${item.runId}` : `/app/replay/${item.runId}`;
}

function keyOf(entry: Entry): string {
  return entry.type === "folder" ? `f:${entry.folder.id}` : `i:${entry.item.id}`;
}

export function LibraryBrowser({ folders: initialFolders, items: initialItems, folderId, view, guest }: { folders: LibraryFolder[]; items: LibraryItem[]; folderId: string | null; view: View; guest: boolean }) {
  const router = useRouter();
  const [folders, setFolders] = useState(initialFolders);
  const [items, setItems] = useState(initialItems);
  const [layout, setLayout] = useStored("library-layout", "grid", ["grid", "list"] as const);
  const [source, setSource] = useState({ initialFolders, initialItems });
  if (source.initialFolders !== initialFolders || source.initialItems !== initialItems) {
    setSource({ initialFolders, initialItems });
    setFolders(initialFolders);
    setItems(initialItems);
  }
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState(0);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const entries: Entry[] = useMemo(() => {
    if (view === "starred") return items.filter((item) => item.starred).map((item) => ({ type: "item", item }));
    if (view === "recent") return [...items].sort((a, b) => (b.openedAt ?? b.updatedAt).localeCompare(a.openedAt ?? a.updatedAt)).slice(0, 12).map((item) => ({ type: "item", item }));
    return [...folders.filter((f) => f.parentId === folderId).map((folder) => ({ type: "folder" as const, folder })), ...items.filter((i) => i.folderId === folderId).map((item) => ({ type: "item" as const, item }))];
  }, [folders, items, folderId, view]);

  const crumbs = breadcrumbs(folders, folderId);
  const chosen = entries.filter((entry) => selected.has(keyOf(entry)));

  async function run(action: Promise<ActionResult>, rollback: () => void, success?: Toast) {
    const result = await action;
    if (!result.ok) {
      rollback();
      setToast({ text: result.error });
    } else if (success) setToast(success);
    router.refresh();
  }

  function split(list: Entry[]) {
    return { folderIds: list.flatMap((e) => (e.type === "folder" ? [e.folder.id] : [])), itemIds: list.flatMap((e) => (e.type === "item" ? [e.item.id] : [])) };
  }

  function trash(list: Entry[]) {
    if (guest || list.length === 0) return;
    const { folderIds, itemIds } = split(list);
    const before = { folders, items };
    setFolders((all) => all.filter((f) => !folderIds.includes(f.id)));
    setItems((all) => all.filter((i) => !itemIds.includes(i.id)));
    setSelected(new Set());
    void run(trashEntries(folderIds, itemIds), () => (setFolders(before.folders), setItems(before.items)), {
      text: `Moved ${list.length} to trash`,
      undo: () => {
        setFolders(before.folders);
        setItems(before.items);
        void run(trashEntries(folderIds, itemIds, true), () => undefined, { text: "Restored" });
      },
    });
  }

  function move(list: Entry[], target: string | null) {
    if (guest || list.length === 0) return;
    const { folderIds, itemIds } = split(list);
    if (folderIds.some((id) => id === target || !canMoveFolder(folders, id, target))) {
      setToast({ text: "A folder cannot move inside itself." });
      return;
    }
    const before = { folders, items };
    setFolders((all) => all.map((f) => (folderIds.includes(f.id) ? { ...f, parentId: target } : f)));
    setItems((all) => all.map((i) => (itemIds.includes(i.id) ? { ...i, folderId: target } : i)));
    setSelected(new Set());
    setMoving(false);
    const name = target ? (folders.find((f) => f.id === target)?.name ?? "folder") : "Library";
    void run(moveEntries(folderIds, itemIds, target), () => (setFolders(before.folders), setItems(before.items)), { text: `Moved ${list.length} to ${name}` });
  }

  function star(item: LibraryItem) {
    if (guest) return;
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, starred: !item.starred } : i)));
    void run(setStarred(item.id, !item.starred), () => setItems((all) => all.map((i) => (i.id === item.id ? { ...i, starred: item.starred } : i))));
  }

  function rename(entry: Entry, name: string) {
    setRenaming(null);
    const trimmed = name.trim();
    const current = entry.type === "folder" ? entry.folder.name : entry.item.name;
    if (guest || !trimmed || trimmed === current) return;
    if (entry.type === "folder") {
      setFolders((all) => all.map((f) => (f.id === entry.folder.id ? { ...f, name: trimmed } : f)));
      void run(renameEntry("folder", entry.folder.id, trimmed), () => setFolders((all) => all.map((f) => (f.id === entry.folder.id ? { ...f, name: current } : f))));
    } else {
      setItems((all) => all.map((i) => (i.id === entry.item.id ? { ...i, name: trimmed } : i)));
      void run(renameEntry("item", entry.item.id, trimmed), () => setItems((all) => all.map((i) => (i.id === entry.item.id ? { ...i, name: current } : i))));
    }
  }

  async function newFolder() {
    if (guest) return;
    const result = await createFolder(folderId, "New folder");
    if (!result.ok) setToast({ text: result.error });
    else if (result.id) {
      setFolders((all) => [...all, { id: result.id!, parentId: folderId, name: "New folder", updatedAt: new Date().toISOString() }]);
      setRenaming(`f:${result.id}`);
    }
    router.refresh();
  }

  function open(entry: Entry) {
    router.push(entry.type === "folder" ? `/app/library/${entry.folder.id}` : hrefFor(entry.item));
  }

  function click(event: MouseEvent, entry: Entry, index: number) {
    const key = keyOf(entry);
    setFocus(index);
    setSelected((current) => {
      if (event.ctrlKey || event.metaKey) {
        const next = new Set(current);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }
      if (event.shiftKey) {
        const anchor = entries.findIndex((e) => current.has(keyOf(e)));
        const [a, b] = anchor < 0 ? [index, index] : [Math.min(anchor, index), Math.max(anchor, index)];
        return new Set(entries.slice(a, b + 1).map(keyOf));
      }
      return new Set([key]);
    });
  }

  function onKey(event: KeyboardEvent, entry: Entry, index: number) {
    const columns = layout === "grid" ? Math.max(1, Math.round((refs.current[0]?.parentElement?.clientWidth ?? 1) / ((refs.current[0]?.clientWidth ?? 1) + 16))) : 1;
    const go = (to: number) => {
      const target = Math.min(entries.length - 1, Math.max(0, to));
      setFocus(target);
      refs.current[target]?.focus();
      if (!event.shiftKey) setSelected(new Set([keyOf(entries[target]!)]));
      else setSelected((current) => new Set([...current, keyOf(entries[target]!)]));
    };
    if (event.key === "ArrowRight") go(index + 1);
    else if (event.key === "ArrowLeft") go(index - 1);
    else if (event.key === "ArrowDown") go(index + columns);
    else if (event.key === "ArrowUp") go(index - columns);
    else if (event.key === "Enter") open(entry);
    else if (event.key === " ") {
      setSelected((current) => {
        const next = new Set(current);
        const key = keyOf(entry);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    } else if (event.key === "Delete") trash(chosen.length ? chosen : [entry]);
    else if (event.key === "F2" && !guest) setRenaming(keyOf(entry));
    else if (event.key.toLowerCase() === "a" && (event.ctrlKey || event.metaKey)) setSelected(new Set(entries.map(keyOf)));
    else return;
    event.preventDefault();
  }

  function dragStart(event: DragEvent, entry: Entry) {
    if (guest) return;
    const key = keyOf(entry);
    const list = selected.has(key) ? [...selected] : [key];
    event.dataTransfer.setData("text/plain", list.join(","));
    event.dataTransfer.effectAllowed = "move";
  }

  function drop(event: DragEvent, target: string | null) {
    event.preventDefault();
    setDropTarget(null);
    const keys = event.dataTransfer.getData("text/plain").split(",").filter(Boolean);
    const all: Entry[] = [...folders.map((folder) => ({ type: "folder" as const, folder })), ...items.map((item) => ({ type: "item" as const, item }))];
    move(all.filter((e) => keys.includes(keyOf(e))), target);
  }

  const toolButton = "inline-flex min-h-11 items-center gap-2 rounded-md border border-divider-strong bg-surface px-3 text-sm hover:bg-surface-2 disabled:opacity-50";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <nav aria-label="Library views" className="flex gap-1">
          {(["all", "starred", "recent"] as const).map((v) => (
            <Link key={v} href={v === "all" ? "/app/library" : `/app/library?view=${v}`} aria-current={view === v ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 text-sm ${view === v ? "bg-accent-soft font-semibold" : "hover:bg-surface-2"}`}>
              {v === "all" ? "All files" : v === "starred" ? "Starred" : "Recent"}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex flex-wrap gap-2">
          {!guest && view === "all" && (
            <button type="button" onClick={newFolder} className={toolButton}>
              <FolderPlus size={16} aria-hidden="true" />
              New folder
            </button>
          )}
          <div role="group" aria-label="Layout" className="flex">
            <button type="button" aria-pressed={layout === "grid"} aria-label="Grid view" onClick={() => setLayout("grid")} className={`inline-flex size-11 items-center justify-center rounded-l-md border border-divider-strong ${layout === "grid" ? "bg-accent-soft" : "bg-surface"}`}>
              <LayoutGrid size={16} aria-hidden="true" />
            </button>
            <button type="button" aria-pressed={layout === "list"} aria-label="List view" onClick={() => setLayout("list")} className={`inline-flex size-11 items-center justify-center rounded-r-md border border-l-0 border-divider-strong ${layout === "list" ? "bg-accent-soft" : "bg-surface"}`}>
              <List size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      {view === "all" && (
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex flex-wrap items-center gap-1 text-sm">
            <li>
              <Link href="/app/library" onDragOver={(e) => (e.preventDefault(), setDropTarget("root"))} onDragLeave={() => setDropTarget(null)} onDrop={(e) => drop(e, null)} className={`inline-flex min-h-11 items-center rounded-md px-2 hover:bg-surface-2 ${dropTarget === "root" ? "bg-accent-soft" : ""}`} aria-current={folderId === null ? "page" : undefined}>
                Library
              </Link>
            </li>
            {crumbs.map((crumb) => (
              <li key={crumb.id} className="flex items-center gap-1">
                <ChevronRight size={14} aria-hidden="true" className="text-text-2" />
                <Link href={`/app/library/${crumb.id}`} aria-current={crumb.id === folderId ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-md px-2 hover:bg-surface-2">
                  {crumb.name}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {chosen.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-divider bg-surface-2 p-2 text-sm" role="toolbar" aria-label="Selection actions">
          <span className="px-2">{chosen.length} selected</span>
          {guest ? (
            <Link href="/sign-up" className="inline-flex min-h-11 items-center px-2 font-semibold underline underline-offset-4">
              Duplicate to my workspace
            </Link>
          ) : (
            <>
              {chosen.length === 1 && (
                <button type="button" className={toolButton} onClick={() => setRenaming(keyOf(chosen[0]!))}>
                  <Pencil size={16} aria-hidden="true" />
                  Rename
                </button>
              )}
              <button type="button" className={toolButton} onClick={() => setMoving((v) => !v)} aria-expanded={moving}>
                <FolderInput size={16} aria-hidden="true" />
                Move to
              </button>
              <button type="button" className={toolButton} onClick={() => trash(chosen)}>
                <Trash2 size={16} aria-hidden="true" />
                Move to trash
              </button>
            </>
          )}
          <button type="button" className="ml-auto inline-flex min-h-11 items-center px-2 text-text-2 hover:text-text" onClick={() => setSelected(new Set())}>
            Clear
          </button>
          {moving && (
            <ul className="basis-full grid gap-1 border-t border-divider pt-2" aria-label="Move destination">
              <li>
                <button type="button" className="min-h-11 w-full rounded-md px-3 text-left hover:bg-surface" onClick={() => move(chosen, null)}>
                  Library (top level)
                </button>
              </li>
              {folders.map((f) => (
                <li key={f.id}>
                  <button type="button" className="min-h-11 w-full rounded-md px-3 text-left hover:bg-surface" onClick={() => move(chosen, f.id)}>
                    {[...breadcrumbs(folders, f.id)].map((c) => c.name).join(" / ")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {entries.length === 0 ? (
        <div className="rounded-md border border-dashed border-divider-strong p-10 text-center text-text-2">
          {view === "starred" ? "Star a run to keep it here." : view === "recent" ? "Runs you open show up here." : "This folder is empty. Save a run from any replay, scenario or comparison."}
        </div>
      ) : (
        <ul className={layout === "grid" ? "grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-4" : "grid gap-1"} aria-label="Library items">
          {entries.map((entry, index) => {
            const key = keyOf(entry);
            const isSelected = selected.has(key);
            const name = entry.type === "folder" ? entry.folder.name : entry.item.name;
            const Icon = entry.type === "folder" ? Folder : kindIcon[entry.item.kind];
            const sub = entry.type === "folder" ? `${items.filter((i) => i.folderId === entry.folder.id).length + folders.filter((f) => f.parentId === entry.folder.id).length} inside` : `${kindLabel[entry.item.kind]} · ${entry.item.runId}`;
            return (
              <li
                key={key}
                draggable={!guest && renaming !== key}
                onDragStart={(e) => dragStart(e, entry)}
                onDragOver={entry.type === "folder" ? (e) => (e.preventDefault(), setDropTarget(key)) : undefined}
                onDragLeave={entry.type === "folder" ? () => setDropTarget(null) : undefined}
                onDrop={entry.type === "folder" ? (e) => drop(e, entry.folder.id) : undefined}
                className={`group relative flex cursor-default gap-3 rounded-md border transition-colors duration-150 ${layout === "grid" ? "flex-col p-4" : "min-h-12 items-center px-3"} ${isSelected ? "border-accent bg-accent-soft" : "border-divider bg-surface hover:bg-surface-2"} ${dropTarget === key ? "ring-2 ring-accent" : ""}`}
              >
                <button
                  type="button"
                  ref={(el) => {
                    refs.current[index] = el;
                  }}
                  aria-label={`Select ${name}`}
                  aria-pressed={isSelected}
                  tabIndex={index === focus ? 0 : -1}
                  onClick={(e) => click(e, entry, index)}
                  onDoubleClick={() => open(entry)}
                  onKeyDown={(e) => renaming === key || onKey(e, entry, index)}
                  className="absolute inset-0 rounded-md"
                />
                <Icon size={layout === "grid" ? 24 : 18} aria-hidden="true" className={`pointer-events-none relative z-10 ${entry.type === "folder" ? "text-accent" : "text-text-2"}`} />
                <div className="pointer-events-none relative z-10 min-w-0 flex-1">
                  {renaming === key ? (
                    <input
                      autoFocus
                      defaultValue={name}
                      aria-label="New name"
                      maxLength={80}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") rename(entry, e.currentTarget.value);
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      onBlur={(e) => rename(entry, e.currentTarget.value)}
                      className="pointer-events-auto h-9 w-full rounded border border-divider-strong bg-bg px-2 text-sm"
                    />
                  ) : (
                    <Link href={entry.type === "folder" ? `/app/library/${entry.folder.id}` : hrefFor(entry.item)} onClick={(e) => e.stopPropagation()} className="pointer-events-auto inline-flex min-h-7 max-w-full items-center truncate font-medium hover:underline">
                      {name}
                    </Link>
                  )}
                  <p className="num truncate text-xs text-text-2">{sub}</p>
                </div>
                {entry.type === "item" && (
                  <button
                    type="button"
                    disabled={guest}
                    onClick={(e) => (e.stopPropagation(), star(entry.item))}
                    aria-label={entry.item.starred ? `Unstar ${name}` : `Star ${name}`}
                    aria-pressed={entry.item.starred}
                    className={`relative z-10 inline-flex size-11 items-center justify-center rounded-md hover:bg-surface ${layout === "grid" ? "absolute top-1 right-1" : ""}`}
                  >
                    <Star size={16} aria-hidden="true" className={entry.item.starred ? "fill-[var(--warning)] text-[var(--warning)]" : "text-text-2"} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-text-2">Arrow keys move, Space selects, Enter opens, F2 renames, Delete moves to trash. Drag onto a folder or the Library crumb to move.</p>
      {toast && (
        <div role="status" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-md border border-divider bg-surface px-4 py-2 text-sm shadow-lg">
          {toast.text}
          {toast.undo && (
            <button type="button" onClick={() => (toast.undo?.(), setToast(null))} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
