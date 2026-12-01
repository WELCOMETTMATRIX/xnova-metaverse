import { useEffect } from "react";
import { Bot, Sparkles } from "lucide-react";
import { CHARACTERS, type Character } from "./citizen";
import { characterStore, nextCharacter, useCharacter } from "./character-store";

const ICON: Record<Character, string> = { robot: "🤖", boy: "🧑", girl: "👧", custom: "🧩" };

/** HUD control to transform between the robot and the cute human characters (C cycles). */
export default function CharacterSwitcher({ className = "", hotkey = false }: { className?: string; hotkey?: boolean }) {
  const current = useCharacter();
  useEffect(() => {
    if (!hotkey) return;
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.code === "KeyC" && !e.metaKey && !e.ctrlKey) characterStore.getState().set(nextCharacter(characterStore.getState().character));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [hotkey]);
  return (
    <div className={`glass pointer-events-auto flex items-center gap-1 rounded-full p-1 ${className}`} role="radiogroup" aria-label="Character">
      <span className="hidden items-center gap-1 pl-2 pr-1 font-mono text-[10px] tracking-[0.2em] text-muted-foreground sm:flex"><Sparkles className="size-3 text-primary" />TRANSFORM</span>
      {CHARACTERS.map((c) => (
        <button
          key={c.id}
          role="radio"
          aria-checked={current === c.id}
          aria-label={c.label}
          title={`${c.label} (C to cycle)`}
          onClick={() => characterStore.getState().set(c.id)}
          className={`grid size-9 place-items-center rounded-full text-lg transition ${current === c.id ? "bg-primary text-primary-foreground shadow-[0_0_18px_var(--primary)]" : "hover:bg-white/10"}`}
        >
          {c.id === "robot" ? <Bot className="size-5" /> : <span aria-hidden>{ICON[c.id]}</span>}
        </button>
      ))}
    </div>
  );
}
