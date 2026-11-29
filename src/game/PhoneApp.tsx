import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Phone as PhoneIcon, Video, Delete, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";
import { listContacts, myNumber } from "./contacts-api";
import { calls, formatDial, isValidNumber } from "./calls";

/** Phone app: own number, friends' contacts and a dial pad that calls friends by number. */
export default function PhoneApp({ onSignIn }: { onSignIn: () => void }) {
  const { user } = useSession();
  const [tab, setTab] = useState<"contacts" | "keypad">("contacts");
  const [dial, setDial] = useState("");
  const mine = useQuery({ queryKey: ["my-number", user?.id], queryFn: () => myNumber(user!.id), enabled: !!user });
  const contacts = useQuery({ queryKey: ["contacts", user?.id], queryFn: () => listContacts(user!.id), enabled: !!user, refetchInterval: 10000 });
  if (!user) return <div className="space-y-3 p-2 text-center text-sm"><p>Sign in to get your XNOVA number and call friends.</p><Button size="sm" onClick={onSignIn}>Sign in</Button></div>;
  const call = (id: string, name: string, video: boolean) => { try { calls.dial(id, name, video); } catch (e) { toast.error(e instanceof Error ? e.message : "Call failed"); } };
  const dialNumber = (video: boolean) => {
    const c = contacts.data?.find((x) => x.number === dial);
    if (!isValidNumber(dial)) toast.error("Enter a 7-digit number.");
    else if (dial === mine.data) toast.error("That's your own number.");
    else if (!c) toast.error("That number isn't in your contacts. Add the citizen as a friend first.");
    else call(c.id, c.name, video);
  };
  return <div className="space-y-3">
    <div className="rounded-2xl bg-white/5 p-3 text-center">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">My number</p>
      <button className="mx-auto flex items-center gap-2 font-mono text-xl font-bold" aria-label="Copy my number" onClick={() => { if (mine.data) { void navigator.clipboard?.writeText(mine.data); toast.success("Number copied"); } }}>{mine.isLoading ? "…" : mine.data ?? "Not assigned"}{mine.data && <Copy className="size-3 opacity-60" />}</button>
    </div>
    <div className="grid grid-cols-2 gap-1 rounded-full bg-white/5 p-1 text-xs">
      {(["contacts", "keypad"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full py-1.5 capitalize ${tab === t ? "bg-primary text-primary-foreground" : ""}`}>{t}</button>)}
    </div>
    {tab === "contacts" ? <div className="space-y-1.5">
      {contacts.isLoading && <p className="text-xs text-muted-foreground">Loading contacts…</p>}
      {contacts.error && <p role="alert" className="text-xs text-destructive">Couldn't load contacts.</p>}
      {contacts.data?.length === 0 && <p className="text-xs text-muted-foreground">No contacts yet. Add citizens as friends — once they accept, their number appears here.</p>}
      {contacts.data?.map((c) => <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-white/5 p-2">
        <div className="min-w-0"><p className="truncate text-sm font-medium">{c.name}</p><p className="font-mono text-[11px] text-muted-foreground">{c.number ?? "No number"}</p></div>
        <div className="flex shrink-0 gap-1"><Button size="icon" variant="secondary" className="size-8 rounded-full" aria-label={`Voice call ${c.name}`} onClick={() => call(c.id, c.name, false)}><PhoneIcon className="size-3.5" /></Button><Button size="icon" className="size-8 rounded-full" aria-label={`Video call ${c.name}`} onClick={() => call(c.id, c.name, true)}><Video className="size-3.5" /></Button></div>
      </div>)}
    </div> : <div className="space-y-2">
      <div className="flex h-10 items-center justify-center gap-2 font-mono text-2xl"><span aria-label="Dialed number">{dial || " "}</span>{dial && <button aria-label="Delete digit" onClick={() => setDial(formatDial(dial.replace(/\D/g, "").slice(0, -1)))}><Delete className="size-4" /></button>}</div>
      <div className="grid grid-cols-3 gap-2">{["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", ""].map((d, i) => d ? <button key={i} onClick={() => setDial(formatDial(dial + d))} className="h-11 rounded-full bg-white/10 text-lg font-semibold hover:bg-white/20">{d}</button> : <span key={i} />)}</div>
      <div className="flex justify-center gap-3"><Button className="rounded-full bg-green-600 hover:bg-green-500" onClick={() => dialNumber(false)}><PhoneIcon className="size-4" />Call</Button><Button className="rounded-full" onClick={() => dialNumber(true)}><Video className="size-4" />Video</Button></div>
    </div>}
  </div>;
}
