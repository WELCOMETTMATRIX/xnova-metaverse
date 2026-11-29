import type { Player } from "./sim";

/** Keys 1-6 trigger these emotes; moving or jumping cancels them. */
export const EMOTES = [
  { key: "1", id: "emote", label: "Wave" },
  { key: "2", id: "dance", label: "Dance" },
  { key: "3", id: "victory", label: "Cheer" },
  { key: "4", id: "sit", label: "Sit" },
  { key: "5", id: "punch_combo", label: "Combo" },
  { key: "6", id: "magic_attack", label: "Magic" },
] as const;
export type EmoteId = (typeof EMOTES)[number]["id"];
export const LOOPING_EMOTES = new Set<string>(["dance", "sit"]);
export const isEmote = (v: unknown): v is EmoteId => EMOTES.some((e) => e.id === v);

/** Animation clip for the current movement state; locomotion always wins over emotes. */
export function pickClip(p: Player): string {
  if (!p.grounded && Math.abs(p.vy) > 1.5) return "jump";
  if (p.moving > 1.3) return "run";
  if (p.moving > 0.12) return "walk";
  return p.emote ?? "idle";
}
