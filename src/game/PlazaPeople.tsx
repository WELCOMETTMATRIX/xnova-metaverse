import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, UserPlus, Check, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addFriend, listFriends, acceptFriend } from "./social-api";
import { useSession } from "./session";
import { phone } from "./phone-store";
import type { LiveRoom } from "./Multiplayer";

export default function PlazaPeople({ live, instance, setInstance }: { live: LiveRoom; instance: string; setInstance: (s: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const { user } = useSession();
  const qc = useQueryClient();
  const friends = useQuery({ queryKey: ["friends", user?.id], enabled: !!user, queryFn: () => user ? listFriends(user.id) : Promise.resolve([]), refetchInterval: 3000 });
  const requests = friends.data?.filter((f) => f.incoming && f.status === "pending").length ?? 0;
  return <div className="glass pointer-events-auto absolute left-5 top-28 z-20 w-56 rounded-lg p-2 text-xs">
    <div className="flex items-center justify-between"><Button variant="ghost" size="sm" onClick={() => setExpanded((v) => !v)} className="h-7 px-1"><Users className="size-4 text-accent" />{live.peers.length + (live.status === "Live" ? 1 : 0)}/8 citizens</Button><Button size="icon" variant="ghost" className="size-7" aria-label="Open community phone" onClick={() => phone.openApp("community")}><MessageCircle className="size-4" /></Button></div>
    {requests > 0 && <Button variant="secondary" size="sm" className="mt-2 h-7 w-full text-[10px]" aria-label="View friend requests" onClick={() => phone.openApp("messages")}><UserPlus className="size-3" />{requests} friend request{requests === 1 ? "" : "s"}</Button>}
    <div className="flex items-center gap-2 px-1"><span className={live.status === "Live" ? "text-success" : "text-muted-foreground"}>{live.status}</span><select aria-label="Plaza instance" value={instance} onChange={(e) => setInstance(e.target.value)} className="ml-auto rounded bg-secondary p-1 text-[10px]">{Array.from({ length: 8 }, (_, i) => <option key={i} value={String(i + 1)}>Plaza {i + 1}</option>)}</select></div>
    {expanded && <div className="mt-2 space-y-1 border-t border-border pt-2">{!live.peers.length && <p className="p-1 text-muted-foreground">No other citizens here yet.</p>}{live.peers.map((p) => { const f = friends.data?.find((v) => v.profile.id === p.userId); return <div key={p.id} className="flex items-center gap-1 px-1 py-1"><span className="min-w-0 flex-1 truncate">{p.name}{p.userId ? "" : " · guest"}</span>{p.userId && user && p.userId !== user.id && <Button aria-label={f?.incoming && f.status === "pending" ? `Accept ${p.name}` : `Add ${p.name}`} variant="secondary" size="icon" className="size-7" disabled={f?.status === "accepted" || !!f && !f.incoming} onClick={async () => { try { if (f?.incoming && f.status === "pending") await acceptFriend(f.friendshipId); else if (p.userId) await addFriend(user.id, p.userId); await qc.invalidateQueries({ queryKey: ["friends"] }); toast.success(f?.incoming ? "Friend accepted" : "Friend request sent"); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't add friend"); } }}>{f?.status === "accepted" ? <Check className="size-3" /> : <UserPlus className="size-3" />}</Button>}</div>; })}</div>}
  </div>;
}