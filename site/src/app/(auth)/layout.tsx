import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/Mark";
import { FogAisles } from "@/components/scenery/FogAisles";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TAGLINE } from "@/lib/site";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="FleetSim home">
            <Wordmark />
          </Link>
          <ThemeToggle />
        </div>
        <main id="main" className="flex flex-1 items-center py-12">
          {children}
        </main>
      </div>
      <div className="relative hidden overflow-hidden border-l border-divider bg-surface-2 lg:block">
        <FogAisles still />
        <p className="absolute bottom-10 left-10 max-w-sm font-display text-3xl font-semibold">{TAGLINE}</p>
      </div>
    </div>
  );
}
