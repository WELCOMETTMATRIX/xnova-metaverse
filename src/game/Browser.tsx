import { useEffect, useRef, useState } from "react";
import { ExternalLink, Minus, RotateCw, X, Globe, Grid2X2, Smartphone, Move, Maximize2, Minimize2, Scaling, LoaderCircle } from "lucide-react";
import { browser, useBrowser } from "./browser-store";
import { input } from "./input";
import { phone } from "./phone-store";
import { clampPanel } from "./panel-layout";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { checkEmbed } from "./embed.functions";

/** Shows the app in a frame, or a clear open-in-new-tab card when the site refuses to be embedded. */
function AppFrame({ url, title, reload }: { url: string; title: string; reload: number }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const check = useQuery({ queryKey: ["embed", url], queryFn: () => checkEmbed({ data: { url } }), staleTime: 60 * 60_000, retry: 0 });
  useEffect(() => { setLoaded(false); setFailed(false); }, [url, reload]);
  if (check.data?.embeddable === false || failed) return (
    <div className="grid h-full place-items-center bg-background p-6 text-center">
      <div className="max-w-xs space-y-3">
        <Globe className="mx-auto size-8 text-primary" />
        <p className="text-sm font-semibold">{title} can't open inside the metaverse</p>
        <p className="text-xs text-muted-foreground">Open the app on its own page, then return to XNOVA whenever you're ready.</p>
        <Button asChild><a href={url} target="_blank" rel="noreferrer"><ExternalLink className="size-4" />Open in new tab</a></Button>
      </div>
    </div>
  );
  return <div className="relative h-full min-h-0 w-full flex-1 bg-background">
    {!loaded && <div role="status" className="absolute inset-0 z-10 grid place-items-center bg-background p-6 text-center">
      <div><LoaderCircle className="mx-auto size-7 animate-spin text-primary" /><p className="mt-3 text-sm font-semibold">Opening {title}</p><p className="mt-1 text-xs text-muted-foreground">Connecting you securely…</p></div>
    </div>}
    <iframe key={`${url}-${reload}`} src={url} title={title} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} className="absolute inset-0 size-full bg-background" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" allow="clipboard-write; fullscreen; autoplay" />
  </div>;
}

export default function Browser() {
  const s = useBrowser();
  const [reload, setReload] = useState(0);
  const [tiled, setTiled] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [bounds, setBounds] = useState({ width: 900, height: 600 });
  const [offset, setOffset] = useState({ x: 12, y: 64 });
  const gesture = useRef<{ mode: "move" | "resize"; x: number; y: number; width: number; height: number; ox: number; oy: number } | null>(null);
  useEffect(() => {
    const fit = () => { setBounds((b) => clampPanel(b.width, b.height, window.innerWidth, window.innerHeight - 64)); setOffset((o) => ({ x: Math.max(0, Math.min(o.x, 12)), y: Math.max(0, Math.min(o.y, 64)) })); };
    fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit);
  }, []);
  const leave = () => { browser.show(false); input.enabled = true; if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); };
  const active = s.tabs.find((t) => t.id === s.active);
  const first = Math.floor(Math.max(0, s.tabs.findIndex((t) => t.id === s.active)) / 4) * 4;
  const start = (mode: "move" | "resize", e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); gesture.current = { mode, x: e.clientX, y: e.clientY, ...bounds, ox: offset.x, oy: offset.y }; };
  const drag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current; if (!g) return;
    if (g.mode === "resize") setBounds(clampPanel(g.width + e.clientX - g.x, g.height + e.clientY - g.y, window.innerWidth - offset.x, window.innerHeight - offset.y));
    else setOffset({ x: Math.max(0, Math.min(window.innerWidth - bounds.width, g.ox + e.clientX - g.x)), y: Math.max(0, Math.min(window.innerHeight - bounds.height, g.oy + e.clientY - g.y)) });
  };
  const finish = () => { gesture.current = null; };
  if (!s.tabs.length) return null;
  return <>
    {!s.open && <Button variant="secondary" onClick={() => browser.show(true)} className="glass pointer-events-auto absolute bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full text-sm"><Globe className="size-4 text-primary" />{s.tabs.length} open apps</Button>}
    <div data-app-panel data-expanded={expanded} className={`app-panel pointer-events-auto absolute z-40 flex flex-col overflow-hidden border border-border bg-background shadow-2xl ${expanded ? "inset-0 rounded-none" : "rounded-lg"} ${s.open ? "" : "hidden"}`} style={expanded ? undefined : { left: offset.x, top: offset.y, width: bounds.width, height: bounds.height }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-border bg-card px-1 py-1">
        <Button variant="ghost" size="icon" title="Move app window" aria-label="Move app window" disabled={expanded} className="touch-none cursor-move" onPointerDown={(e) => start("move", e)} onPointerMove={drag} onPointerUp={finish} onPointerCancel={finish}><Move className="size-4" /></Button>
        <span className="min-w-0 flex-1 truncate text-[10px] font-semibold sm:text-xs">XNOVA APPS · {s.tabs.length}</span>
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="icon" title="Four app views" aria-label="Four app views" aria-pressed={tiled} onClick={() => setTiled((v) => !v)}><Grid2X2 className="size-4" /></Button>
          <Button variant="ghost" size="icon" title={expanded ? "Restore app window" : "Expand apps to full screen"} aria-label={expanded ? "Restore app window" : "Expand apps to full screen"} onClick={() => setExpanded((v) => !v)}>{expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</Button>
          <Button variant="ghost" size="icon" title="Back to phone" aria-label="Back to phone" onClick={() => { leave(); phone.show(true); }}><Smartphone className="size-4" /></Button>
          <Button variant="ghost" size="icon" title="Minimize browser" aria-label="Minimize browser" onClick={leave}><Minus className="size-4" /></Button>
          <Button variant="ghost" size="icon" title="Close all apps" aria-label="Close all apps" onClick={() => { s.tabs.forEach((t) => browser.close(t.id)); leave(); }}><X className="size-4" /></Button>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border p-1">
        {s.tabs.map((t) => <div key={t.id} className={`flex max-w-48 shrink-0 items-center rounded-md ${t.id === s.active ? "bg-secondary" : "text-muted-foreground"}`}><Button variant="ghost" size="sm" className="max-w-36 truncate text-xs" onClick={() => browser.focus(t.id)}>{t.title}</Button><Button variant="ghost" size="icon" className="size-7" aria-label={`Close ${t.title}`} onClick={() => browser.close(t.id)}><X className="size-3" /></Button></div>)}
      </div>
      {active && <div className="flex shrink-0 items-center gap-1 bg-secondary p-1">
        <Button variant="ghost" size="icon" aria-label="Reload" onClick={() => setReload((r) => r + 1)}><RotateCw className="size-4" /></Button>
        <form className="min-w-0 flex-1" onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get("url"); if (typeof v === "string" && v) browser.navigate(active.id, v); }}><input aria-label="App address" key={active.url} name="url" defaultValue={active.url} className="w-full rounded-md bg-background px-2 py-2 font-mono text-xs outline-hidden focus:ring-2 focus:ring-ring" /></form>
        <Button asChild size="sm"><a href={active.url} target="_blank" rel="noreferrer"><ExternalLink className="size-3" />Open</a></Button>
      </div>}
      <div className={`relative min-h-0 flex-1 ${tiled ? "grid grid-cols-2 grid-rows-2" : ""}`}>
        {s.tabs.map((tab, i) => <div key={tab.id} className={tiled ? (i >= first && i < first + 4 ? "relative flex min-h-0 min-w-0 flex-col border border-border" : "hidden") : (tab.id === s.active ? "absolute inset-0" : "hidden")}>
          {tiled && <div className="flex shrink-0 items-center justify-between gap-1 bg-card pl-2"><span className="truncate text-[10px]">{tab.title}</span><div className="flex"><Button variant="ghost" size="icon" className="size-7" aria-label={`Expand ${tab.title}`} onClick={() => { browser.focus(tab.id); setTiled(false); setExpanded(true); }}><Maximize2 className="size-3" /></Button><Button asChild variant="ghost" size="icon" className="size-7"><a href={tab.url} target="_blank" rel="noreferrer" aria-label={`Open ${tab.title} externally`}><ExternalLink className="size-3" /></a></Button></div></div>}
          <AppFrame url={tab.url} title={tab.title} reload={reload} />
        </div>)}
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-border bg-card px-2 text-[10px] text-muted-foreground"><span className="truncate">{active?.title}</span>{!expanded && <Button variant="ghost" size="icon" className="size-7 touch-none cursor-nwse-resize" title="Resize app window" aria-label="Resize app window" onPointerDown={(e) => start("resize", e)} onPointerMove={drag} onPointerUp={finish} onPointerCancel={finish}><Scaling className="size-3" /></Button>}</div>
    </div>
  </>;
}
