import { RotateCcw } from "lucide-react";
import { OUTFIT_COLORS, useAppearance, type Character } from "./appearance";

function Swatches({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (hex: string | null) => void;
}) {
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{label}</span>
        <span className="text-xs text-primary">
          {value ? (OUTFIT_COLORS.find((c) => c.hex === value)?.name ?? value) : "Original"}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`rounded-sm border px-2.5 py-1 text-[11px] uppercase tracking-wider transition ${
            value === null
              ? "border-primary bg-primary/15 text-primary"
              : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
          }`}
        >
          Original
        </button>
        {OUTFIT_COLORS.map((c) => {
          const active = value === c.hex;
          return (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              aria-label={`${label} ${c.name}`}
              aria-pressed={active}
              onClick={() => onChange(c.hex)}
              className={`size-8 rounded-full border-2 transition-transform hover:scale-110 ${
                active ? "scale-110 border-primary ring-2 ring-primary/40" : "border-border"
              }`}
              style={{ backgroundColor: c.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function StylePanel() {
  const { character, top, bottom, setCharacter, setTop, setBottom } = useAppearance();
  const chars: { id: Character; label: string; note: string }[] = [
    { id: "boy", label: "Boy", note: "Classic silhouette" },
    { id: "girl", label: "Girl", note: "Chic silhouette" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2.5 text-[11px] uppercase tracking-[0.25em] text-muted-foreground">Character</p>
        <div className="grid grid-cols-2 gap-2.5">
          {chars.map((c) => {
            const active = character === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCharacter(c.id)}
                className={`rounded-sm border px-3 py-3 text-left transition ${
                  active
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-border bg-card/40 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                <div className="font-display text-sm tracking-[0.2em] text-foreground">{c.label}</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">{c.note}</div>
              </button>
            );
          })}
        </div>
      </div>

      <Swatches label="Top color" value={top} onChange={setTop} />
      <Swatches label={character === "girl" ? "Skirt color" : "Trousers color"} value={bottom} onChange={setBottom} />

      <button
        type="button"
        onClick={() => { setTop(null); setBottom(null); }}
        disabled={top === null && bottom === null}
        className="flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition hover:border-primary/50 hover:text-foreground disabled:opacity-40"
      >
        <RotateCcw className="size-3.5" /> Reset outfit colors
      </button>
    </div>
  );
}