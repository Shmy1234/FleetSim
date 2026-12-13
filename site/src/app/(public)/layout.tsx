import type { ReactNode } from "react";
import { Footer, TopBar } from "@/components/shell/PublicChrome";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
