import { Button } from "@/components/ui/button";
import { useAppHost } from "./app-host";
import type { AppHost } from "./apps";

const HOSTS: { id: AppHost; label: string }[] = [
  { id: "lovable", label: "Lovable" },
  { id: "vercel", label: "Vercel" },
];

/** Chooses the real Lovable or Vercel deployment opened by external phone apps. */
export default function AppHostSwitch() {
  const host = useAppHost((s) => s.host);
  const setHost = useAppHost((s) => s.setHost);
  return (
    <div className="rounded-xl bg-background/50 p-2" aria-label="App deployment">
      <p className="mb-1.5 text-[11px] text-muted-foreground">Open apps from</p>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {HOSTS.map((h) => (
          <Button
            key={h.id}
            type="button"
            size="sm"
            variant={host === h.id ? "default" : "ghost"}
            aria-pressed={host === h.id}
            aria-label={`Open apps from ${h.label}`}
            onClick={() => setHost(h.id)}
            className="h-7 text-xs"
          >
            {h.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
