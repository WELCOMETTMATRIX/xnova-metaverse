import { useSyncExternalStore } from "react";
let open = false;
let destination: "messages" | "community" | "gear" | null = null;
const listeners = new Set<() => void>();
export const phone = { show(value: boolean) { open = value; destination = null; listeners.forEach((fn) => fn()); }, toggle() { this.show(!open); }, openApp(screen: "messages" | "community" | "gear") { open = true; destination = screen; listeners.forEach((fn) => fn()); } };
export function usePhone() { return useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => open, () => false); }
export function usePhoneDestination() { return useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => destination, () => null); }