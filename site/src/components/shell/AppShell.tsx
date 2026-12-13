"use client";

import { BarChart3, Bot, Boxes, FolderOpen, GitCompare, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Play, Search, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Wordmark } from "@/components/brand/Mark";
import { Chat } from "@/components/ai/Chat";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { authClient } from "@/lib/auth-client";
import { useStored } from "@/lib/useStored";

export const NAV = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/library", label: "Library", icon: FolderOpen },
  { href: "/app/scenarios", label: "Scenarios", icon: Boxes },
  { href: "/app/replay", label: "Warehouse replay", icon: Play },
  { href: "/app/metrics", label: "Fleet metrics", icon: BarChart3 },
  { href: "/app/compare", label: "Compare", icon: GitCompare },
  { href: "/app/ask", label: "Ask AI", icon: Bot },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

type Props = { children: ReactNode; viewer: { name: string; guest: boolean }; usage: { used: number; limit: number }; runs: { id: string; title: string }[]; turnstileSiteKey: string | null };

function active(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

function currentRun(pathname: string): string | null {
  const match = /^\/app\/(?:scenarios|replay|metrics|compare)\/([a-z0-9-]+)/.exec(pathname);
  return match?.[1] ?? null;
}

export function AppShell({ children, viewer, usage: initialUsage, runs, turnstileSiteKey }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebar, setSidebar] = useStored("sidebar", "open", ["open", "collapsed"] as const);
  const collapsed = sidebar === "collapsed";
  const [lastPath, setLastPath] = useState(pathname);
  const [mobile, setMobile] = useState(false);
  const [palette, setPalette] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [usage, setUsage] = useState(initialUsage);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const paletteInput = useRef<HTMLInputElement>(null);
  const paletteDialog = useRef<HTMLDivElement>(null);
  const paletteTrigger = useRef<HTMLElement | null>(null);

  function closePalette(restore = true) {
    setPalette(false);
    if (restore) {
      const target = paletteTrigger.current;
      window.requestAnimationFrame(() => target?.focus());
    }
  }

  function openPalette() {
    paletteTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery("");
    setCursor(0);
    setPalette(true);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette((open) => {
          if (open) {
            const target = paletteTrigger.current;
            window.requestAnimationFrame(() => target?.focus());
            return false;
          }
          paletteTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setQuery("");
          setCursor(0);
          return true;
        });
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setAskOpen((value) => !value);
      }
      if (event.key === "Escape") {
        setPalette((open) => {
          if (open) {
            const target = paletteTrigger.current;
            window.requestAnimationFrame(() => target?.focus());
          }
          return false;
        });
        setAskOpen(false);
        setMobile(false);
      }
    };
    const onUsage = (event: Event) => {
      const detail = (event as CustomEvent<{ used?: number; limit?: number }>).detail;
      if (typeof detail.used === "number" && typeof detail.limit === "number") setUsage({ used: detail.used, limit: detail.limit });
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("ai-usage", onUsage);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("ai-usage", onUsage);
    };
  }, []);

  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMobile(false);
    setPalette(false);
  }

  const commands = useMemo(() => {
    const all = [...NAV.map((item) => ({ href: item.href, label: item.label, hint: "Page" })), ...runs.flatMap((run) => [{ href: `/app/replay/${run.id}`, label: `Replay ${run.title}`, hint: run.id }])];
    const q = query.trim().toLowerCase();
    return (q ? all.filter((c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)) : all).slice(0, 8);
  }, [query, runs]);

  function toggleCollapsed() {
    setSidebar(collapsed ? "open" : "collapsed");
  }

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const left = Math.max(0, usage.limit - usage.used);
  const nav = (
    <nav aria-label="App" className="grid gap-1">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={active(pathname, href) ? "page" : undefined} title={collapsed ? label : undefined} className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm ${active(pathname, href) ? "bg-accent-soft font-semibold text-text" : "text-text-2 hover:bg-surface-2 hover:text-text"}`}>
          <Icon size={18} aria-hidden="true" className="shrink-0" />
          <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:flex">
      <aside inert={palette} aria-hidden={palette || undefined} className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col gap-6 border-r border-divider bg-surface p-3 transition-transform duration-150 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${mobile ? "translate-x-0" : "-translate-x-full"} ${collapsed ? "lg:w-[4.25rem]" : "lg:w-64"}`} aria-label="Sidebar">
        <div className="flex min-h-11 items-center justify-between gap-2 px-1">
          <Link href="/app" aria-label="FleetSim dashboard" className={collapsed ? "lg:hidden" : ""}>
            <Wordmark />
          </Link>
          <button type="button" onClick={toggleCollapsed} className="hidden size-11 items-center justify-center rounded-md hover:bg-surface-2 lg:inline-flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => setMobile(false)} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-2 lg:hidden" aria-label="Close menu">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {nav}
        <div className={`mt-auto grid gap-3 text-sm ${collapsed ? "lg:hidden" : ""}`}>
          <div>
            <div className="flex justify-between text-text-2">
              <span>AI questions left today</span>
              <span className="num">{left}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-surface-2" role="progressbar" aria-label="AI questions used today" aria-valuemin={0} aria-valuemax={usage.limit} aria-valuenow={usage.used}>
              <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (usage.used / Math.max(1, usage.limit)) * 100)}%` }} />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate">{viewer.guest ? "Guest" : viewer.name}</span>
            <button type="button" onClick={signOut} className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-text-2 hover:bg-surface-2 hover:text-text">
              <LogOut size={16} aria-hidden="true" />
              {viewer.guest ? "Leave demo" : "Sign out"}
            </button>
          </div>
        </div>
      </aside>
      {mobile && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobile(false)} aria-hidden="true" />}
      <div inert={palette} aria-hidden={palette || undefined} className="flex min-w-0 flex-1 flex-col">
        {viewer.guest && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider bg-accent-soft px-4 py-2 text-sm">
            <span>You are in the shared demo workspace. It is read-only and resets every night.</span>
            <Link href="/sign-up" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              Create your own workspace
            </Link>
          </div>
        )}
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-divider bg-bg px-4 py-2">
          <button type="button" onClick={() => setMobile(true)} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-2 lg:hidden" aria-label="Open menu">
            <Menu size={18} aria-hidden="true" />
          </button>
          <button type="button" onClick={openPalette} className="inline-flex min-h-11 flex-1 items-center gap-2 rounded-md border border-divider bg-surface px-3 text-sm text-text-2 hover:bg-surface-2 sm:max-w-sm">
            <Search size={16} aria-hidden="true" />
            Search pages and runs
            <kbd className="ml-auto hidden rounded border border-divider px-1.5 text-xs sm:inline">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => setAskOpen(true)} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm hover:bg-surface-2" aria-expanded={askOpen}>
            <Bot size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Ask</span>
            <kbd className="hidden rounded border border-divider px-1.5 text-xs sm:inline">Ctrl J</kbd>
          </button>
          <ThemeToggle />
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
      {askOpen && (
        <div role="dialog" aria-modal="false" aria-label="Ask the copilot" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-4 border-l border-divider bg-bg p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Ask the copilot</h2>
            <button type="button" onClick={() => setAskOpen(false)} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-2" aria-label="Close panel">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <Chat runId={currentRun(pathname)} turnstileSiteKey={viewer.guest ? turnstileSiteKey : null} compact />
        </div>
      )}
      {palette && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onClick={() => closePalette()}>
          <div
            ref={paletteDialog}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="w-full max-w-lg overflow-hidden rounded-lg border border-divider bg-surface shadow-xl"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key !== "Tab" || !paletteDialog.current) return;
              const focusable = Array.from(paletteDialog.current.querySelectorAll<HTMLElement>("input, a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])"));
              if (focusable.length === 0) return;
              const first = focusable[0]!;
              const last = focusable[focusable.length - 1]!;
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <input
              ref={paletteInput}
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setCursor(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setCursor((c) => Math.min(c + 1, commands.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setCursor((c) => Math.max(c - 1, 0));
                } else if (event.key === "Enter" && commands[cursor]) router.push(commands[cursor].href);
              }}
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-activedescendant={commands[cursor] ? `palette-${cursor}` : undefined}
              aria-label="Search pages and runs"
              placeholder="Search pages and runs"
              className="h-12 w-full border-b border-divider bg-surface px-4 outline-none"
            />
            <ul id="palette-list" role="listbox" className="max-h-80 overflow-y-auto p-2">
              {commands.map((command, index) => (
                <li key={command.href} id={`palette-${index}`} role="option" aria-selected={index === cursor}>
                  <Link href={command.href} onMouseEnter={() => setCursor(index)} className={`flex min-h-11 items-center justify-between gap-2 rounded-md px-3 text-sm ${index === cursor ? "bg-accent-soft" : ""}`}>
                    <span>{command.label}</span>
                    <span className="num text-xs text-text-2">{command.hint}</span>
                  </Link>
                </li>
              ))}
              {commands.length === 0 && <li className="px-3 py-2 text-sm text-text-2">Nothing matches that search.</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
