import { useSyncExternalStore } from "react";

/** Pure call state machine; WebRTC wiring lives in CallManager. */
export type CallPhase = "idle" | "calling" | "ringing" | "connecting" | "live" | "ended";
export type CallState = { phase: CallPhase; peerId: string | null; peerName: string; video: boolean; callId: string | null; reason?: string; startedAt?: number };
export type Signal =
  | { type: "offer"; callId: string; from: string; fromName: string; video: boolean; sdp: string }
  | { type: "answer"; callId: string; from: string; sdp: string }
  | { type: "ice"; callId: string; from: string; candidate: RTCIceCandidateInit }
  | { type: "hangup" | "decline" | "busy"; callId: string; from: string };

export const IDLE: CallState = { phase: "idle", peerId: null, peerName: "", video: false, callId: null };

/** Reducer for incoming signals; returns the next state (unchanged when the signal doesn't apply). */
export function onSignal(s: CallState, sig: Signal, isFriend: (id: string) => boolean): CallState {
  if (sig.type === "offer") {
    if (!isFriend(sig.from)) return s;
    if (s.phase !== "idle" && s.phase !== "ended") return s; // busy: caller is told separately
    return { phase: "ringing", peerId: sig.from, peerName: sig.fromName, video: sig.video, callId: sig.callId };
  }
  if (sig.callId !== s.callId || sig.from !== s.peerId) return s;
  if (sig.type === "answer" && s.phase === "calling") return { ...s, phase: "connecting" };
  if (sig.type === "decline") return { ...s, phase: "ended", reason: "Call declined" };
  if (sig.type === "busy") return { ...s, phase: "ended", reason: "Line busy" };
  if (sig.type === "hangup") return { ...s, phase: "ended", reason: s.phase === "ringing" ? "Missed call" : "Call ended" };
  return s;
}
export const isValidNumber = (n: string) => /^\d{3}-\d{4}$/.test(n);
export const formatDial = (digits: string) => { const d = digits.replace(/\D/g, "").slice(0, 7); return d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; };

let state: CallState = IDLE;
const subs = new Set<() => void>();
let dialer: ((id: string, name: string, video: boolean) => void) | null = null;
export const calls = {
  get: () => state,
  set(next: CallState) { state = next; subs.forEach((f) => f()); },
  register(fn: typeof dialer) { dialer = fn; },
  dial(id: string, name: string, video: boolean) { if (dialer) dialer(id, name, video); else throw new Error("Sign in to make calls."); },
};
export const useCall = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => IDLE);
