import { useEffect, useRef, useState, type Dispatch, type RefObject } from "react";
import type { PlaybackAction, PlaybackState } from "./playback";

const FRAME_MS = 160;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.(REDUCED_MOTION)?.matches ?? false,
  );
  useEffect(() => {
    const media = window.matchMedia?.(REDUCED_MOTION);
    if (!media) return;
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function useReplayClock(
  stage: RefObject<HTMLElement>,
  { playing, speed }: PlaybackState,
  dispatch: Dispatch<PlaybackAction>,
) {
  const inView = useRef(true);
  useEffect(() => {
    if (!stage.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      inView.current = entry?.isIntersecting ?? false;
      if (!inView.current) dispatch({ type: "pause" });
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [stage, dispatch]);

  useEffect(() => {
    if (!playing) return;
    const canAdvance = () => inView.current && !document.hidden;
    const pauseIfHidden = () => {
      if (!canAdvance()) dispatch({ type: "pause" });
    };
    if (!canAdvance()) {
      pauseIfHidden();
      return;
    }
    const handle = window.setInterval(() => {
      if (canAdvance()) dispatch({ type: "advance" });
    }, FRAME_MS / speed);
    document.addEventListener("visibilitychange", pauseIfHidden);
    return () => {
      window.clearInterval(handle);
      document.removeEventListener("visibilitychange", pauseIfHidden);
    };
  }, [playing, speed, dispatch]);
  return inView;
}
