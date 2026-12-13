"use client";

import { BookmarkPlus } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { saveToLibrary } from "@/server/library-actions";
import type { ItemKind } from "@/server/samples";

export function SaveButton({ runId, kind, name, guest }: { runId: string; kind: ItemKind; name: string; guest: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (guest) {
    return (
      <Link href="/sign-up" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-divider-strong bg-surface px-4 text-sm font-medium hover:bg-surface-2">
        <BookmarkPlus size={16} aria-hidden="true" />
        Duplicate to my workspace
      </Link>
    );
  }
  return (
    <span className="inline-flex items-center gap-3">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await saveToLibrary(runId, kind, name);
            setMessage(result.ok ? "Saved to your library" : result.error);
          })
        }
      >
        <BookmarkPlus size={16} aria-hidden="true" />
        Save to library
      </Button>
      <span role="status" className="text-sm text-text-2">
        {message}
      </span>
    </span>
  );
}
