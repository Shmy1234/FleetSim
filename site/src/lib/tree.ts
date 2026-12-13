export type FolderNode = { id: string; parentId: string | null; name: string };

export function breadcrumbs(folders: FolderNode[], folderId: string | null): FolderNode[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const path: FolderNode[] = [];
  const seen = new Set<string>();
  let current = folderId ? byId.get(folderId) : undefined;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

export function descendants(folders: FolderNode[], folderId: string): Set<string> {
  const result = new Set<string>([folderId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const folder of folders) {
      if (folder.parentId && result.has(folder.parentId) && !result.has(folder.id)) {
        result.add(folder.id);
        grew = true;
      }
    }
  }
  return result;
}

export function canMoveFolder(folders: FolderNode[], folderId: string, target: string | null): boolean {
  if (target === null) return true;
  return !descendants(folders, folderId).has(target);
}

export function cleanName(name: string): string | null {
  const trimmed = name.replace(/\s+/g, " ").trim().slice(0, 80);
  return trimmed.length > 0 ? trimmed : null;
}
