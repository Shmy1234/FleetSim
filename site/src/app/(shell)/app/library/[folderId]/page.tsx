import { LibraryPage } from "@/components/library/LibraryPage";

export const metadata = { title: "Library" };

export default async function Page({ params }: { params: Promise<{ folderId: string }> }) {
  const { folderId } = await params;
  return <LibraryPage folderId={/^[0-9a-f-]{36}$/.test(folderId) ? folderId : "missing"} view={undefined} />;
}
