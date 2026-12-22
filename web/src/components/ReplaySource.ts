import { createContext, useContext } from "react";

export const InjectedReplay = createContext(false);

export function useReplaySource() {
  return useContext(InjectedReplay) ? "Injected simulation" : "Recorded simulation";
}
