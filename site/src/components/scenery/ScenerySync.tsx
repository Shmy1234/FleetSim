"use client";

import { useEffect } from "react";

export function ScenerySync() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-scenery]");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let visible = true;
    const apply = () => {
      frame = 0;
      root.style.setProperty("--scroll", String(window.scrollY));
    };
    const onScroll = () => {
      if (visible && !frame) frame = requestAnimationFrame(apply);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      root.classList.toggle("scenery-paused", !visible);
    });
    observer.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
