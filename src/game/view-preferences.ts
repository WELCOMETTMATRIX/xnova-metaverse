import { useSyncExternalStore } from "react";
import type { Theme } from "./rooms";

export type RoomLighting = Theme | "room";
/** Personal view settings: stored only in this browser and never sent to other players or saved to rooms. */
export type ViewPreferences = { theme: Theme; quality: "balanced" | "high"; roomTheme: RoomLighting };
const initial: ViewPreferences = { theme: "dusk", quality: "balanced", roomTheme: "room" };
const THEME_LIST: Theme[] = ["dusk", "noon", "night", "studio"];
const isTheme = (t: unknown): t is Theme => THEME_LIST.includes(t as Theme);
/** The lighting this player sees in a room: their own override, otherwise the creator's setting. */
export const roomLighting = (pref: RoomLighting, roomTheme: Theme): Theme => pref === "room" ? roomTheme : pref;
export const nextRoomLighting = (pref: RoomLighting): RoomLighting => { const all: RoomLighting[] = ["room", ...THEME_LIST]; return all[(all.indexOf(pref) + 1) % all.length] ?? "room"; };
let value = initial;
const listeners = new Set<() => void>();
export function parseViewPreferences(raw: unknown): ViewPreferences {
  const p = raw as Partial<ViewPreferences> | null;
  return { theme: isTheme(p?.theme) ? p.theme : "dusk", quality: p?.quality === "high" ? "high" : "balanced", roomTheme: isTheme(p?.roomTheme) ? p.roomTheme : "room" };
}
export const viewPreferences = {
  load() { try { value = parseViewPreferences(JSON.parse(localStorage.getItem("xnova-view") ?? "null")); listeners.forEach((f) => f()); } catch { /* Use safe defaults. */ } },
  set(patch: Partial<ViewPreferences>) {
    value = parseViewPreferences({ ...value, ...patch });
    try { localStorage.setItem("xnova-view", JSON.stringify(value)); } catch { /* Private browsers can deny storage. */ }
    listeners.forEach((f) => f());
  },
  get: () => value,
};
export function useViewPreferences() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, viewPreferences.get, () => initial);
}