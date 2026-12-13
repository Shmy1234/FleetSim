import Link from "next/link";
import { Wordmark } from "@/components/brand/Mark";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { REPO_URL } from "@/lib/site";

export function TopBar() {
  return (
    <header className="relative z-10 border-b border-divider/70 bg-bg/90">
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/" aria-label="FleetSim home">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link href="/sign-in" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-surface-2">
            Sign in
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  const links = [
    ["/download", "Download"],
    ["/ai", "About the copilot"],
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
  ];
  return (
    <footer className="border-t border-divider">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-text-2">
        <p>Every result on this site is simulated by the FleetSim C++ engine.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map(([href, label]) => (
            <li key={href}>
              <Link href={href!} className="inline-flex min-h-6 items-center hover:text-text hover:underline">
                {label}
              </Link>
            </li>
          ))}
          <li>
            <a href={REPO_URL} className="inline-flex min-h-6 items-center hover:text-text hover:underline">
              Source on GitHub
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

