export type AppHost = "lovable" | "vercel";
export type XApp = { name: string; url?: string; vercelUrl?: string; desc: string; icon: string; hue: number };

/** Returns only a real deployed URL; unavailable hosts never fall back silently. */
export function appUrl(app: XApp, host: AppHost): string | null {
  return (host === "vercel" ? app.vercelUrl : app.url) ?? null;
}

/** The XNOVA app directory. Both addresses come from the project's published app portfolio. */
export const APPS: XApp[] = [
  { name: "Notes 3D", url: "https://mindgarden-note.lovable.app", vercelUrl: "https://mindgarden-note.vercel.app", desc: "AI notes, 3D, hand gestures & controls", icon: "🧠", hue: 150 },
  { name: "XNOVA Docs", url: "https://xnov-docu.lovable.app", desc: "Guides, architecture and technical documentation", icon: "📚", hue: 205 },
  { name: "XNOVA AI", url: "https://loy-ai.lovable.app", desc: "Your XNOVA AI assistant", icon: "🤖", hue: 175 },
  { name: "V Chess", url: "https://vchess.lovable.app", desc: "Play chess in the XNOVA universe", icon: "♟️", hue: 220 },
  { name: "Website I", url: "https://anomalyxis.lovable.app", desc: "AAA website design", icon: "✨", hue: 180 },
  { name: "Website II", url: "https://anomalyxis1.lovable.app/", vercelUrl: "https://anomalyxis1.vercel.app/", desc: "AAA website design and website phone", icon: "⚡", hue: 35 },
  { name: "The Space", url: "https://thespacex.lovable.app/", vercelUrl: "https://thespacex.vercel.app/", desc: "NFT mini metaverse", icon: "🚀", hue: 220 },
  { name: "Website III", url: "https://anomalyxis-04.lovable.app/", desc: "AAA website design", icon: "🌀", hue: 230 },
  { name: "Nucleus", url: "https://nucleus-x.lovable.app/", vercelUrl: "https://nucleus-x-nine.vercel.app", desc: "AI nuclear reactor & path discovery", icon: "⚛️", hue: 190 },
  { name: "Quantum", url: "https://quantum-playground-studio.lovable.app/", desc: "Quantum playground with qubits", icon: "🔮", hue: 280 },
  { name: "Museum", url: "https://lovablemuseumx.lovable.app/", vercelUrl: "https://lovablemuseumx-ruddy.vercel.app", desc: "Lovable creators & profiles museum", icon: "🏛️", hue: 30 },
  { name: "Atlas", url: "https://atlas-of-web-worlds.lovable.app/", vercelUrl: "https://atlas-of-web-worlds.vercel.app", desc: "Interactive internet encyclopedia", icon: "🌐", hue: 200 },
  { name: "Memexcorp", url: "https://memexcorp-comic.lovable.app/", vercelUrl: "https://memexcorp-comicverse.vercel.app", desc: "NFT comic and Comicverse", icon: "🦸", hue: 0 },
  { name: "Planet Swarm", url: "https://planetswarm.lovable.app/", vercelUrl: "https://planetlife-eta.vercel.app/", desc: "9-in-1 ecosystem, cameras & layers", icon: "🪐", hue: 260 },
  { name: "Veil Hunter", url: "https://veilhunter.lovable.app/", desc: "3D startup & product discovery", icon: "🎯", hue: 340 },
  { name: "Agenda", url: "https://agendaxnova.lovable.app/", desc: "Public & private developer agendas", icon: "📅", hue: 100 },
  { name: "Holo Card", url: "https://holocard.lovable.app", vercelUrl: "https://holocard-gilt.vercel.app/", desc: "AAA 3D digital profile cards", icon: "💳", hue: 300 },
  { name: "Wallet", url: "https://xnovaterminal.lovable.app/", vercelUrl: "https://xnova-wallet-app-sandy.vercel.app/", desc: "Educational crypto meme wallet", icon: "👛", hue: 170 },
  { name: "Token Launch", url: "https://xnovasolanax.lovable.app/", desc: "Educational Solana meme token launch", icon: "🔥", hue: 15 },
  { name: "Tron", url: "https://tron-terminal.lovable.app", vercelUrl: "https://tron-terminal-alpha.vercel.app", desc: "Crypto with paper trading", icon: "📈", hue: 120 },
  { name: "Cube", url: "https://cube-market.lovable.app/", vercelUrl: "https://cube-market.vercel.app/", desc: "Crypto with paper trade", icon: "🧊", hue: 210 },
  { name: "3D Token", url: "https://mythic-coin-gallery.lovable.app/", desc: "3D token NFT project", icon: "💎", hue: 240 },
  { name: "Cosmic", url: "https://cosmic-explorer-x.lovable.app", desc: "Cosmic explorer", icon: "🌌", hue: 270 },
  { name: "Vytron", url: "https://vytronv2.lovable.app/", vercelUrl: "https://vytronv2.vercel.app", desc: "AI crypto engine & alerts", icon: "🪙", hue: 45 },
  { name: "Stream X", url: "https://xtik.lovable.app", desc: "Twitch streams and live channels", icon: "📺", hue: 265 },
  { name: "NFT World Pack", url: "https://pack-verse.lovable.app", desc: "A pack of collectible NFT worlds", icon: "🧩", hue: 215 },
];

export const ABOUT = {
  title: "XNOVA",
  tagline: "A creator-built metaverse",
  body: "XNOVA City is a public reality built by its citizens. Walk the city, enter worlds other players publish, build your own rooms and minigames in the Creator Hub, and stay connected with friends through your phone.",
  creator: "ANOMALYXIS",
};
