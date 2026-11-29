import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/** Floating way back to XNOVA City from the shopping districts. */
export function BackToCity() {
  return (
    <Link to="/" className="glass fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.25em] text-foreground">
      <ArrowLeft className="size-3.5 text-primary" /> XNOVA City
    </Link>
  );
}
