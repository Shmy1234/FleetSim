import Link from "next/link";
import { Wordmark } from "@/components/brand/Mark";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <Wordmark />
      <h1 className="font-display text-3xl font-semibold">You are offline</h1>
      <p className="text-text-2">Replays load from the server, so they need a connection. Reconnect, then reload this page.</p>
      <Link href="/" className="underline underline-offset-4">
        Back to the home page
      </Link>
    </main>
  );
}
