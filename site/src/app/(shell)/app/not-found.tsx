import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="font-display text-4xl font-semibold">Not found</h1>
      <p className="mt-2 text-text-2">That run or folder does not exist in this workspace.</p>
      <Link href="/app" className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4">
        Back to the dashboard
      </Link>
    </div>
  );
}
