/** Decide from response headers whether a site allows being shown inside another site's frame. */
export function frameAllowed(xFrameOptions: string | null, csp: string | null): boolean {
  const xfo = (xFrameOptions ?? "").trim().toLowerCase();
  if (xfo === "deny" || xfo === "sameorigin") return false;
  const directive = (csp ?? "").split(";").map((d) => d.trim().toLowerCase()).find((d) => d.startsWith("frame-ancestors"));
  if (!directive) return true;
  const sources = directive.split(/\s+/).slice(1);
  return sources.includes("*");
}
/** Only public https hosts are checked; blocks localhost and literal IPs so the check can't reach private networks. */
export function checkableUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    const h = u.hostname;
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^[\d.]+$/.test(h) || h.includes(":")) return null;
    return u;
  } catch { return null; }
}
