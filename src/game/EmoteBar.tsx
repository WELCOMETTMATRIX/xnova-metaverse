import { useEffect } from "react";
import type { Player } from "./sim";
import { EMOTES } from "./emotes";

/** Emote buttons plus number-key shortcuts; the sim clears the emote once the player moves. */
export default function EmoteBar({ player }: { player: Player }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const em = EMOTES.find((x) => x.key === e.key);
      if (em && player.grounded) player.emote = player.emote === em.id ? undefined : em.id;
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [player]);
  return <div className="pointer-events-auto absolute bottom-12 left-5 hidden gap-1 sm:flex" aria-label="Emotes">
    {EMOTES.map((e) => <button key={e.id} onClick={() => { if (player.grounded) player.emote = e.id; }} className="glass rounded-full px-2.5 py-1 text-[10px] font-semibold"><span className="mr-1 font-mono text-primary">{e.key}</span>{e.label}</button>)}
  </div>;
}
