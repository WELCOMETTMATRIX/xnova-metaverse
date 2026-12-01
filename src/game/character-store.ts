import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import { isCharacter, type Character } from "./citizen";

type State = { character: Character; switchedAt: number; customModel: string | null; set: (c: Character) => void; setCustomModel: (path: string | null) => void };

/** The playable character (robot or cute humans). Kept in this browser and mirrored to the signed-in profile. */
export const characterStore = create<State>()(
  persist(
    (set, get) => ({
      character: "boy",
      switchedAt: 0,
      customModel: null,
      setCustomModel: (customModel) => {
        set({ customModel });
        void supabase.auth.getUser().then(({ data }) => {
          if (data.user) void supabase.from("profiles").update({ custom_model: customModel ?? "" }).eq("id", data.user.id);
        });
      },
      set: (character) => {
        if (character === get().character) return;
        set({ character, switchedAt: Date.now() });
        void supabase.auth.getUser().then(({ data }) => {
          if (data.user) void supabase.from("profiles").update({ character }).eq("id", data.user.id);
        });
      },
    }),
    { name: "xnova-character", skipHydration: true, partialize: (s) => ({ character: s.character, customModel: s.customModel }) },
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
  const m = characterStore((s) => s.customModel);
  if (c === "custom" && !m) return "boy";
  return isCharacter(c) ? c : "boy";
}

/** Next character in the cycle, used by the C key. */
export function nextCharacter(c: Character): Character {
  return c === "boy" ? "girl" : c === "girl" ? "robot" : "boy";
}

export const useCustomModel = () => characterStore((s) => s.customModel);
