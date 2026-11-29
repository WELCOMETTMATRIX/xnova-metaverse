import { Html, Text } from "@react-three/drei";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { browser, safeWebUrl } from "./browser-store";
import { checkEmbed } from "./embed.functions";

// drei Html transform renders (400 / DISTANCE) CSS px per world unit; 160px/unit keeps the page sharp.
const DISTANCE = 2.5, PX = 400 / DISTANCE;

/** A real in-world webview: the creator's site live in an iframe on the panel, or an open-in-tab card when the site forbids embedding. */
export default function WebviewPanel({ url, name, w, h, d, color, editing }: { url: string; name?: string | undefined; w: number; h: number; d: number; color: string; editing?: boolean | undefined }) {
  const safe = safeWebUrl(url);
  const check = useServerFn(checkEmbed);
  const embed = useQuery({ queryKey: ["embed", safe], queryFn: () => check({ data: { url: safe! } }), enabled: !!safe, staleTime: 600_000 });
  const frameW = w * 0.94, frameH = h * 0.86;
  const blocked = !safe || embed.data?.embeddable === false;
  return (
    <group>
      <mesh position-y={h / 2} castShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} roughness={0.25} metalness={0.6} /></mesh>
      <mesh position={[0, h * 0.47, d / 2 + 0.006]}><planeGeometry args={[frameW, frameH]} /><meshBasicMaterial color="#05070a" /></mesh>
      <Text position={[0, h + 0.18, 0]} fontSize={0.2} maxWidth={w} color="#ffffff" outlineWidth={0.01} outlineColor="#000000">{name || "Webview"}</Text>
      <Html transform occlude distanceFactor={DISTANCE} position={[0, h * 0.47, d / 2 + 0.012]} zIndexRange={[20, 0]}>
        {blocked || embed.isPending ? (
          <div style={{ width: frameW * PX, height: frameH * PX }} className="grid place-items-center rounded-md bg-background/90 p-6 text-center text-foreground">
            <div className="space-y-3">
              <p className="text-2xl font-semibold">{name || "Webview"}</p>
              <p className="text-base text-muted-foreground">{!safe ? "Add a valid https link in the editor." : embed.isPending ? "Loading site…" : "This site doesn't allow being shown inside other pages."}</p>
              {safe && !embed.isPending && <Button size="lg" onClick={() => window.open(safe, "_blank", "noopener,noreferrer")}>Open site ↗</Button>}
            </div>
          </div>
        ) : (
          <div style={{ width: frameW * PX, height: frameH * PX }} className="relative overflow-hidden rounded-md bg-white">
            <iframe src={safe} title={name || "Webview"} className="size-full border-0" style={{ pointerEvents: editing ? "none" : "auto" }} allow="fullscreen; clipboard-write; autoplay" referrerPolicy="no-referrer-when-downgrade" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" />
            {!editing && <button onClick={() => browser.openTab(safe, name || "Room webview")} className="absolute right-2 top-2 rounded bg-black/70 px-3 py-1 text-sm text-white">Expand ↗</button>}
          </div>
        )}
      </Html>
    </group>
  );
}
