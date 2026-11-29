import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, UserPlus, X, Phone, Video } from "lucide-react";
import { calls } from "./calls";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";
import { supabase } from "@/integrations/supabase/client";
import { addFriend, acceptFriend, listFriends } from "./social-api";

export default function CitizenActions({ userId, name, close, style }: { userId: string | null; name: string; close: () => void; style?: string }) {
  const { user } = useSession();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const friends = useQuery({ queryKey: ["friends", user?.id], queryFn: () => user ? listFriends(user.id) : Promise.resolve([]), enabled: !!user, refetchInterval: 3000 });
  const profile = useQuery({ queryKey: ["citizen-public", userId], queryFn: async () => { if (!userId) return null; const { data, error } = await supabase.rpc("citizen_name", { _id: userId }); if (error) throw error; return data ? { display_name: data } : null; }, enabled: !!user && !!userId });
  const friend = friends.data?.find((f) => f.profile.id === userId);
  const pending = friend?.status === "pending";
  const incoming = pending && friend.incoming;
  const title = profile.data?.display_name ?? name;
  return <div className="w-56 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-xl" onPointerDown={(e) => e.stopPropagation()}>
    <div className="mb-3 flex items-center justify-between gap-2"><div className="min-w-0"><strong className="block truncate text-sm">{title}</strong><span className="text-[10px] text-muted-foreground">{style === "nova" ? "Nova robot" : "Classic robot"} · {userId ? "Citizen" : "Guest"}{friend?.status === "accepted" ? " · Friend" : ""}</span></div><Button variant="ghost" size="icon" className="size-7" aria-label="Close citizen card" onClick={close}><X className="size-3" /></Button></div>
    {!user ? <Button asChild size="sm" className="w-full"><Link to="/auth">Sign in to add friends</Link></Button> : !userId ? <p className="text-xs text-muted-foreground">Guest citizen</p> : userId === user.id ? <p className="text-xs text-muted-foreground">Your citizen</p> : <Button variant="secondary" size="sm" className="w-full" disabled={busy || friends.isLoading || !!friends.error || !profile.data || friend?.status === "accepted" || pending && !incoming} onClick={async () => {
      if (!userId) return;
      setBusy(true);
      try { if (incoming && friend) await acceptFriend(friend.friendshipId); else await addFriend(user.id, userId); await qc.invalidateQueries({ queryKey: ["friends"] }); toast.success(incoming ? "Friend accepted" : "Friend request sent"); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't send request"); }
      finally { setBusy(false); }
    }}>{friend?.status === "accepted" ? <><Check className="size-3" />Friends</> : pending && !incoming ? <><Clock className="size-3" />Request sent</> : incoming ? <><Check className="size-3" />Accept request</> : <><UserPlus className="size-3" />Add friend</>}</Button>}
    {friend?.status === "accepted" && userId && <div className="mt-2 grid grid-cols-2 gap-2"><Button size="sm" variant="outline" onClick={() => { try { calls.dial(userId, title, false); } catch (e) { toast.error(e instanceof Error ? e.message : "Call failed"); } }}><Phone className="size-3" />Call</Button><Button size="sm" variant="outline" onClick={() => { try { calls.dial(userId, title, true); } catch (e) { toast.error(e instanceof Error ? e.message : "Call failed"); } }}><Video className="size-3" />Video</Button></div>}
    {(friends.error || profile.error) && <p role="alert" className="mt-2 text-xs text-destructive">Couldn't load citizen. Reopen to retry.</p>}
  </div>;
}