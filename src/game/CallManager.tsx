import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Mic, MicOff, Phone as PhoneIcon, PhoneOff, Video, VideoOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useSession, displayName } from "./session";
import { calls, onSignal, useCall, IDLE, type Signal } from "./calls";
import { listFriends } from "./social-api";

const ICE: RTCConfiguration = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
const RING_TIMEOUT = 35000;
const inbox = (id: string) => `xnova-call:${id}`;

/** Global calling: one inbox channel per signed-in user, WebRTC media peer-to-peer. */
export default function CallManager() {
  const { user } = useSession();
  const call = useCall();
  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const out = useRef<RealtimeChannel | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const offer = useRef<string | null>(null);
  const friends = useRef(new Set<string>());
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [, tick] = useState(0);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);

  const send = async (to: string, sig: Signal) => {
    if (!out.current || out.current.topic !== `realtime:${inbox(to)}`) {
      if (out.current) void supabase.removeChannel(out.current);
      const ch = supabase.channel(inbox(to));
      await new Promise<void>((res) => ch.subscribe((s) => { if (s === "SUBSCRIBED" || s === "CHANNEL_ERROR" || s === "TIMED_OUT") res(); }));
      out.current = ch;
    }
    await out.current.send({ type: "broadcast", event: "signal", payload: sig });
  };
  const cleanup = () => {
    pc.current?.close(); pc.current = null;
    local.current?.getTracks().forEach((t) => t.stop()); local.current = null;
    pendingIce.current = []; offer.current = null;
    setRemote(null); setMuted(false); setCamOff(false);
    if (out.current) { void supabase.removeChannel(out.current); out.current = null; }
  };
  const end = (reason: string) => { cleanup(); calls.set({ ...calls.get(), phase: "ended", reason }); setTimeout(() => { if (calls.get().phase === "ended") calls.set(IDLE); }, 2500); };

  const makePc = (peer: string, callId: string, me: string) => {
    const p = new RTCPeerConnection(ICE);
    p.onicecandidate = (e) => { if (e.candidate) void send(peer, { type: "ice", callId, from: me, candidate: e.candidate.toJSON() }); };
    p.ontrack = (e) => setRemote(e.streams[0] ?? new MediaStream([e.track]));
    p.onconnectionstatechange = () => {
      if (p.connectionState === "connected") calls.set({ ...calls.get(), phase: "live", startedAt: Date.now() });
      if (p.connectionState === "failed") end("Connection failed — your network may block direct calls");
    };
    pc.current = p;
    return p;
  };
  const media = async (video: boolean) => {
    try { return await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { width: 640, height: 480 } : false }); }
    catch { throw new Error(video ? "Camera or microphone permission was blocked." : "Microphone permission was blocked."); }
  };

  useEffect(() => {
    if (!user) { calls.register(null); return; }
    const me = user.id, myName = displayName(user);
    const refreshFriends = () => listFriends(me).then((f) => { friends.current = new Set(f.filter((x) => x.status === "accepted").map((x) => x.profile.id)); }).catch(() => {});
    void refreshFriends();
    const fi = setInterval(refreshFriends, 15000);
    calls.register(async (peerId, peerName, video) => {
      const s = calls.get();
      if (s.phase !== "idle" && s.phase !== "ended") { toast.error("You're already in a call."); return; }
      const callId = crypto.randomUUID();
      calls.set({ phase: "calling", peerId, peerName, video, callId });
      try {
        const stream = await media(video); local.current = stream;
        const p = makePc(peerId, callId, me);
        stream.getTracks().forEach((t) => p.addTrack(t, stream));
        const o = await p.createOffer(); await p.setLocalDescription(o);
        const { data } = await supabase.from("profiles").select("display_name").eq("id", me).maybeSingle();
        await send(peerId, { type: "offer", callId, from: me, fromName: data?.display_name ?? myName, video, sdp: o.sdp ?? "" });
        setTimeout(() => { const c = calls.get(); if (c.callId === callId && c.phase === "calling") { void send(peerId, { type: "hangup", callId, from: me }); end("No answer"); } }, RING_TIMEOUT);
      } catch (e) { end(e instanceof Error ? e.message : "Call failed"); }
    });
    const ch = supabase.channel(inbox(me), { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "signal" }, async ({ payload }) => {
      const sig = payload as Signal;
      if (!sig || typeof sig.from !== "string" || typeof sig.callId !== "string") return;
      const before = calls.get();
      if (sig.type === "offer" && before.phase !== "idle" && before.phase !== "ended" && friends.current.has(sig.from)) { void send(sig.from, { type: "busy", callId: sig.callId, from: me }); return; }
      const next = onSignal(before, sig, (id) => friends.current.has(id));
      if (sig.type === "offer" && next !== before) { offer.current = sig.sdp; calls.set(next); setTimeout(() => { const c = calls.get(); if (c.callId === sig.callId && c.phase === "ringing") end("Missed call"); }, RING_TIMEOUT); return; }
      if (sig.type === "answer" && next !== before && pc.current) { calls.set(next); await pc.current.setRemoteDescription({ type: "answer", sdp: sig.sdp }); for (const c of pendingIce.current.splice(0)) await pc.current.addIceCandidate(c).catch(() => {}); return; }
      if (sig.type === "ice" && sig.callId === before.callId && sig.from === before.peerId) {
        if (pc.current?.remoteDescription) await pc.current.addIceCandidate(sig.candidate).catch(() => {}); else pendingIce.current.push(sig.candidate);
        return;
      }
      if (next.phase === "ended" && before.phase !== "ended") end(next.reason ?? "Call ended");
    }).subscribe();
    return () => { clearInterval(fi); calls.register(null); void supabase.removeChannel(ch); cleanup(); calls.set(IDLE); };
  }, [user?.id]);

  const accept = async () => {
    const s = calls.get(); if (!user || !s.peerId || !s.callId || !offer.current) return;
    calls.set({ ...s, phase: "connecting" });
    try {
      const stream = await media(s.video); local.current = stream;
      const p = makePc(s.peerId, s.callId, user.id);
      stream.getTracks().forEach((t) => p.addTrack(t, stream));
      await p.setRemoteDescription({ type: "offer", sdp: offer.current });
      for (const c of pendingIce.current.splice(0)) await p.addIceCandidate(c).catch(() => {});
      const a = await p.createAnswer(); await p.setLocalDescription(a);
      await send(s.peerId, { type: "answer", callId: s.callId, from: user.id, sdp: a.sdp ?? "" });
    } catch (e) { void send(s.peerId, { type: "hangup", callId: s.callId, from: user.id }); end(e instanceof Error ? e.message : "Couldn't answer"); }
  };
  const hang = (type: "hangup" | "decline") => { const s = calls.get(); if (user && s.peerId && s.callId) void send(s.peerId, { type, callId: s.callId, from: user.id }).finally(() => end(type === "decline" ? "Declined" : "Call ended")); else end("Call ended"); };

  useEffect(() => { if (localVideo.current) localVideo.current.srcObject = local.current; if (remoteVideo.current) remoteVideo.current.srcObject = remote; });
  useEffect(() => { if (call.phase !== "live") return; const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, [call.phase]);

  if (call.phase === "idle") return null;
  const secs = call.startedAt ? Math.floor((Date.now() - call.startedAt) / 1000) : 0;
  const label = call.phase === "calling" ? "Calling…" : call.phase === "ringing" ? `Incoming ${call.video ? "video" : "voice"} call` : call.phase === "connecting" ? "Connecting…" : call.phase === "live" ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : call.reason ?? "Call ended";
  return <div role="dialog" aria-label="Phone call" className="fixed right-4 top-20 z-[60] w-72 overflow-hidden rounded-3xl border border-white/10 bg-black/85 text-white shadow-2xl backdrop-blur-xl">
    {call.video && call.phase !== "ringing" && <div className="relative aspect-[4/3] bg-neutral-900">
      <video ref={remoteVideo} autoPlay playsInline className="size-full object-cover" />
      {!remote && <p className="absolute inset-0 grid place-items-center text-xs text-white/60">Waiting for video…</p>}
      <video ref={localVideo} autoPlay playsInline muted className="absolute bottom-2 right-2 h-16 w-20 rounded-lg border border-white/20 object-cover" />
    </div>}
    {!call.video && <audio ref={remoteVideo as unknown as React.RefObject<HTMLAudioElement>} autoPlay />}
    <div className="p-4 text-center">
      <div className="mx-auto mb-2 grid size-12 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-lg font-bold">{call.peerName.slice(0, 1).toUpperCase()}</div>
      <p className="truncate font-semibold">{call.peerName}</p>
      <p className="text-xs text-white/60">{label}</p>
      <div className="mt-4 flex justify-center gap-3">
        {call.phase === "ringing" ? <>
          <Button size="icon" aria-label="Decline call" className="size-12 rounded-full bg-red-600 hover:bg-red-500" onClick={() => hang("decline")}><PhoneOff /></Button>
          <Button size="icon" aria-label="Answer call" className="size-12 rounded-full bg-green-600 hover:bg-green-500" onClick={() => void accept()}>{call.video ? <Video /> : <PhoneIcon />}</Button>
        </> : call.phase !== "ended" && <>
          <Button size="icon" variant="secondary" aria-label={muted ? "Unmute" : "Mute"} className="size-11 rounded-full" onClick={() => { local.current?.getAudioTracks().forEach((t) => { t.enabled = muted; }); setMuted(!muted); }}>{muted ? <MicOff /> : <Mic />}</Button>
          {call.video && <Button size="icon" variant="secondary" aria-label={camOff ? "Turn camera on" : "Turn camera off"} className="size-11 rounded-full" onClick={() => { local.current?.getVideoTracks().forEach((t) => { t.enabled = camOff; }); setCamOff(!camOff); }}>{camOff ? <VideoOff /> : <Video />}</Button>}
          <Button size="icon" aria-label="Hang up" className="size-11 rounded-full bg-red-600 hover:bg-red-500" onClick={() => hang("hangup")}><PhoneOff /></Button>
        </>}
      </div>
    </div>
  </div>;
}
