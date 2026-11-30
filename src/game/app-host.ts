import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppHost } from "./apps";

type AppHostState = {
  host: AppHost;
  setHost: (host: AppHost) => void;
};

/** Remembers which deployed version of the XNOVA apps this player prefers. */
export const useAppHost = create<AppHostState>()(
  persist(
    (set) => ({ host: "lovable", setHost: (host) => set({ host }) }),
    { name: "xnova-app-host" },
  ),
);
