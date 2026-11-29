import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import { isCharacter, type Character } from "./citizen";

type State = { character: Character; switchedAt: number; set: (c: Character) => void };

/** The playable character (robot or cute humans). Kept in this browser and mirrored to the signed-in profile. */
export const characterStore = create<State>()(
  persist(
    (set, get) => ({
      character: "robot",
      switchedAt: 0,
      set: (character) => {
        if (character === get().character) return;
        set({ character, switchedAt: Date.now() });
        void supabase.auth.getUser().then(({ data }) => {
          if (data.user) void supabase.from("profiles").update({ character }).eq("id", data.user.id);
        });
      },
    }),
    { name: "xnova-character", skipHydration: true, partialize: (s) => ({ character: s.character }) },
  ),
);

let hydrated = false;
export function useCharacter(): Character {
  useEffect(() => {
    if (hydrated) return;
    hydrated = true;
    void characterStore.persist.rehydrate();
  }, []);
  const c = characterStore((s) => s.character);
  return isCharacter(c) ? c : "robot";
}

/** Next character in the cycle, used by the C key. */
export function nextCharacter(c: Character): Character {
  return c === "robot" ? "boy" : c === "boy" ? "girl" : "robot";
}
