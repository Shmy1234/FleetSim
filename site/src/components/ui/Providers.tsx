"use client";

import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { RevealObserver } from "@/components/motion/RevealObserver";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      if ((localStorage.getItem("theme") ?? "system") === "system") {
        document.documentElement.dataset.theme = media.matches ? "dark" : "light";
        window.dispatchEvent(new Event("themechange"));
      }
    };
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {children}
        <RevealObserver />
      </MotionConfig>
    </LazyMotion>
  );
}

export const themeScript = `(function(){try{var t=localStorage.getItem("theme")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}})()`;
