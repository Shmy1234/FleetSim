import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/PageHeader";
import { requireViewer } from "@/server/auth/session";
import { listFolders, listItems } from "@/server/library";
import { LibraryBrowser } from "./LibraryBrowser";

export async function LibraryPage({ folderId, view }: { folderId: string | null; view: string | undefined }) {
  const viewer = await requireViewer();
  const [folders, items] = await Promise.all([listFolders(viewer.id), listItems(viewer.id)]);
  if (folderId && !folders.some((f) => f.id === folderId)) notFound();
  const mode = view === "starred" || view === "recent" ? view : "all";
  const title = folderId ? (folders.find((f) => f.id === folderId)?.name ?? "Library") : "Library";
  return (
    <>
      <PageHeader title={title} description={viewer.guest ? "The demo library is read-only. Create an account to save and organize your own runs." : "Saved runs, scenarios and comparisons. Each opens the seeded engine run it points to."} />
      <LibraryBrowser folders={folders} items={items} folderId={folderId} view={folderId ? "all" : mode} guest={viewer.guest} />
    </>
  );
}
