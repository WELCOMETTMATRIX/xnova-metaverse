import { useSyncExternalStore } from "react";

export type Tab = { id: number; url: string; title: string };
export function safeWebUrl(value: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) return null;
  try { const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`); return url.protocol === "https:" || url.protocol === "http:" ? url.href : null; } catch { return null; }
}
type State = { tabs: Tab[]; active: number; open: boolean };
let state: State = { tabs: [], active: -1, open: false };
const subs = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach((f) => f()); };
let nextId = 1;

export const browser = {
  snapshot() { return state; },
  openTab(url: string, title: string) {
    const safe = safeWebUrl(url);
    if (!safe) return;
    url = safe;
    const existing = state.tabs.find((t) => t.url === url);
    if (existing) return set({ active: existing.id, open: true });
    const tab = { id: nextId++, url, title };
    set({ tabs: [...state.tabs, tab], active: tab.id, open: true });
  },
  close(id: number) {
    const tabs = state.tabs.filter((t) => t.id !== id);
    set({ tabs, active: state.active === id ? (tabs[tabs.length - 1]?.id ?? -1) : state.active, open: tabs.length > 0 && state.open });
  },
  focus(id: number) { set({ active: id }); },
  navigate(id: number, url: string) { const safe = safeWebUrl(url); if (safe) set({ tabs: state.tabs.map((t) => (t.id === id ? { ...t, url: safe } : t)) }); },
  show(open: boolean) { set({ open }); },
};
export function useBrowser() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);
}
