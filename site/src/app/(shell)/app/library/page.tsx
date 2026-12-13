import { LibraryPage } from "@/components/library/LibraryPage";

export const metadata = { title: "Library" };

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  return <LibraryPage folderId={null} view={(await searchParams).view} />;
}
