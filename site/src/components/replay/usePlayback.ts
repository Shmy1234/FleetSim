"use client";

import { useCallback, useEffect, useState } from "react";

export const SPEEDS = [1, 4, 16] as const;

export function usePlayback(lastTick: number, initial = 0) {
  const [tick, setTickState] = useState(Math.min(Math.max(initial, 0), lastTick));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(4);
  const setTick = useCallback((value: number) => setTickState(Math.min(Math.max(Math.round(value), 0), lastTick)), [lastTick]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setTickState((value) => {
        if (value >= lastTick) {
          setPlaying(false);
          return value;
        }
        return Math.min(value + 1, lastTick);
      });
    }, 1000 / (speed * 4));
    return () => window.clearInterval(timer);
  }, [playing, speed, lastTick]);
  const toggle = useCallback(() => {
    setPlaying((value) => {
      if (!value) setTickState((current) => (current >= lastTick ? 0 : current));
      return !value;
    });
  }, [lastTick]);
  return { tick, setTick, playing, toggle, speed, setSpeed };
}
