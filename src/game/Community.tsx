import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";

export default function Community({ onSignIn }: { onSignIn: () => void }) {
  const { user } = useSession();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const q = useQuery({ queryKey: ["community", user?.id], enabled: !!user, refetchInterval: 5000, queryFn: async () => {
    const { data, error } = await supabase.from("community_messages").select("id, sender_id, body, created_at, profiles(display_name)").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return data.reverse();
  } });
  const send = useMutation({ mutationFn: async () => {
    if (!user || !body.trim()) return;
    const { error } = await supabase.from("community_messages").insert({ sender_id: user.id, body: body.trim() });
    if (error) throw error;
  }, onSuccess: () => { setBody(""); qc.invalidateQueries({ queryKey: ["community"] }); }, onError: (e) => toast.error(e.message) });
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [q.data?.length]);
  if (!user) return <div className="space-y-4 text-center"><h3 className="text-lg font-semibold">Community</h3><p className="text-sm text-muted-foreground">Sign in to join the city conversation.</p><Button onClick={onSignIn}>Sign in</Button></div>;
  return <div className="flex h-full min-h-0 flex-col"><h3 className="mb-3 text-lg font-semibold">Community · Plaza</h3>
    <div className="min-h-0 max-h-80 flex-1 space-y-3 overflow-y-auto rounded-lg bg-background/60 p-3">
      {q.isError && <p className="text-xs text-destructive">Chat couldn't load. <Button variant="ghost" onClick={() => q.refetch()}>Retry</Button></p>}
      {!q.data?.length && <p className="text-xs text-muted-foreground">No messages yet.</p>}
      {q.data?.map((m) => <div key={m.id} className="group"><div className="flex items-center gap-1"><span className="text-xs font-semibold text-primary">{m.profiles?.display_name ?? "Citizen"}</span><time className="ml-auto text-[9px] text-muted-foreground">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>{m.sender_id === user.id && <Button size="icon" variant="ghost" className="size-6" aria-label="Delete message" onClick={async () => { const { error } = await supabase.from("community_messages").delete().eq("id", m.id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["community"] }); }}><Trash2 className="size-3" /></Button>}</div><p className="break-words text-sm">{m.body}</p></div>)}<div ref={end} />
    </div><form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}><input aria-label="Community message" maxLength={1000} placeholder="Message the community" className="min-w-0 flex-1 rounded-md bg-muted px-3 py-2 text-sm" value={body} onChange={(e) => setBody(e.target.value)} /><Button size="icon" disabled={send.isPending || !body.trim()} aria-label="Post community message"><Send className="size-4" /></Button></form>
  </div>;
}