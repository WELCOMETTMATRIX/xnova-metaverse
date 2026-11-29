import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = make();
  cache.set(key, t);
  return t;
}

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number], srgb = true) {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  const c = el.getContext("2d")!;
  draw(c);
  const t = new THREE.CanvasTexture(el);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** Seeded random so textures look identical on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function windowsTexture() {
  return cached("windows", () =>
    canvas(128, 256, (c) => {
      const r = rng(19);
      c.fillStyle = "#090a0e"; c.fillRect(0, 0, 128, 256);
      for (let y = 6; y < 256; y += 10) for (let x = 6; x < 128; x += 10) {
        const v = r();
        c.fillStyle = v > 0.84 ? "#f0dcb8" : v > 0.68 ? "#524a3e" : "#12151c";
        c.fillRect(x, y, 5, 6);
      }
    }),
  );
}

/** Polished Nero Marquina or Carrara marble with mineral clouds, natural veins, and optional gold brass inlay. */
export function marbleTexture(base: string, vein: string, inlay: string | null, repeat: [number, number], seed = 7) {
  return cached(`marble-${base}-${vein}-${inlay ?? "n"}-${repeat[0]}x${repeat[1]}-${seed}`, () =>
    canvas(1024, 1024, (c) => {
      const r = rng(seed);
      c.fillStyle = base; c.fillRect(0, 0, 1024, 1024);
      const dark = base.startsWith("#0") || base.startsWith("#1");
      for (let i = 0; i < 48; i++) {
        c.fillStyle = dark ? `rgba(38,36,42,${r() * 0.24})` : `rgba(198,190,178,${r() * 0.2})`;
        c.beginPath();
        c.arc(r() * 1024, r() * 1024, 50 + r() * 240, 0, Math.PI * 2);
        c.fill();
      }
      c.lineCap = "round";
      for (let i = 0; i < 34; i++) {
        let x = r() * 1024, y = r() * 1024;
        const ang = r() * Math.PI * 2;
        const goldVein = dark && i % 6 === 0;
        c.strokeStyle = goldVein ? "#c9a45c" : vein;
        c.globalAlpha = goldVein ? 0.12 + r() * 0.16 : 0.08 + r() * 0.28;
        c.lineWidth = 0.5 + r() * 2.2;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 32; k++) {
          x += Math.cos(ang + (r() - 0.5) * 1.45) * 22;
          y += Math.sin(ang + (r() - 0.5) * 1.45) * 22;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
      if (inlay) {
        c.strokeStyle = inlay; c.globalAlpha = 0.55; c.lineWidth = 4;
        c.strokeRect(2, 2, 1020, 1020);
        c.globalAlpha = 0.25; c.lineWidth = 1.5;
        c.strokeRect(28, 28, 968, 968);
        c.globalAlpha = 1;
      }
    }, repeat),
  );
}

/** Matching bump texture for honed marble slab joints and micro-grain. */
export function marbleBumpTexture(repeat: [number, number], seed = 7) {
  return cached(`marble-bump-${repeat[0]}x${repeat[1]}-${seed}`, () =>
    canvas(512, 512, (c) => {
      const r = rng(seed + 101);
      c.fillStyle = "#888888"; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 18; i++) {
        c.strokeStyle = `rgba(110,110,110,${0.2 + r() * 0.2})`; c.lineWidth = 1 + r() * 1.5;
        c.beginPath(); let x = r() * 512, y = r() * 512; c.moveTo(x, y);
        for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; c.lineTo(x, y); }
        c.stroke();
      }
      c.strokeStyle = "#303030"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 509, 509);
    }, repeat, false),
  );
}

/** Brass museum plaque with product name and price. */
export function plaqueTexture(title: string, price: string) {
  return cached(`plaque-${title}-${price}`, () =>
    canvas(1024, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#151310"); g.addColorStop(1, "#0a0908");
      c.fillStyle = g; c.fillRect(0, 0, 1024, 256);
      c.strokeStyle = "#d4b06a"; c.lineWidth = 5; c.strokeRect(12, 12, 1000, 232);
      c.strokeStyle = "rgba(212,176,106,0.35)"; c.lineWidth = 1.5; c.strokeRect(24, 24, 976, 208);
      c.fillStyle = "#efe5d2"; c.textAlign = "center";
      let size = 52; c.font = `500 ${size}px 'Cinzel', Georgia, serif`;
      const t = title.length > 42 ? `${title.slice(0, 40)}…` : title;
      while (c.measureText(t).width > 910 && size > 26) { size -= 2; c.font = `500 ${size}px 'Cinzel', Georgia, serif`; }
      c.fillText(t, 512, 114);
      c.fillStyle = "#d4b06a"; c.font = "500 44px 'Jost', Georgia, sans-serif";
      c.fillText(price, 512, 196);
    }),
  );
}

/** Engraved brushed-gold lettering for the flagship facade and focal monument. */
export function galleryTitleTexture(title: string, sub: string) {
  return cached(`title-${title}-${sub}`, () =>
    canvas(2048, 512, (c) => {
      c.fillStyle = "#090808"; c.fillRect(0, 0, 2048, 512);
      c.strokeStyle = "rgba(212,176,106,0.38)"; c.lineWidth = 4; c.strokeRect(20, 20, 2008, 472);
      const g = c.createLinearGradient(0, 100, 0, 320);
      g.addColorStop(0, "#fff0cc"); g.addColorStop(0.5, "#d8b46d"); g.addColorStop(1, "#9b783c");
      c.fillStyle = g; c.textAlign = "center";
      c.font = "500 170px 'Cinzel', Georgia, serif";
      c.fillText(title.split("").join(String.fromCharCode(8202)), 1024, 280);
      c.strokeStyle = "#d4b06a"; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(520, 332); c.lineTo(1528, 332); c.stroke();
      c.fillStyle = "#c7b18a"; c.font = "400 44px 'Jost', Georgia, sans-serif";
      c.fillText(sub.split("").join(" "), 1024, 415);
    }),
  );
}

/** High-fashion luxury editorial banner for the curved atrium screens and boutique displays. */
export function editorialBannerTexture(eyebrow: string, heading: string, sub: string, seed = 1) {
  return cached(`banner-${heading}-${seed}`, () =>
    canvas(1024, 640, (c) => {
      const g = c.createLinearGradient(0, 0, 1024, 640);
      g.addColorStop(0, seed % 2 ? "#0d0c0b" : "#11100e");
      g.addColorStop(0.55, seed % 2 ? "#211b14" : "#1c1814");
      g.addColorStop(1, "#090808");
      c.fillStyle = g; c.fillRect(0, 0, 1024, 640);
      const glow = c.createRadialGradient(512, 310, 40, 512, 310, 440);
      glow.addColorStop(0, "rgba(218,182,112,0.18)"); glow.addColorStop(1, "rgba(218,182,112,0)");
      c.fillStyle = glow; c.fillRect(0, 0, 1024, 640);
      c.strokeStyle = "rgba(212,176,106,0.45)"; c.lineWidth = 3; c.strokeRect(24, 24, 976, 592);
      c.strokeStyle = "rgba(212,176,106,0.2)"; c.lineWidth = 1.5; c.strokeRect(40, 40, 944, 560);
      c.textAlign = "center";
      c.fillStyle = "#d4b06a"; c.font = "400 26px 'Jost', sans-serif";
      c.fillText(eyebrow.toUpperCase().split("").join(" "), 512, 215);
      c.fillStyle = "#f5ecd9"; c.font = "500 84px 'Cinzel', Georgia, serif";
      c.fillText(heading, 512, 340);
      c.strokeStyle = "#d4b06a"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(360, 385); c.lineTo(664, 385); c.stroke();
      c.fillStyle = "#b8a482"; c.font = "300 30px 'Jost', sans-serif";
      c.fillText(sub, 512, 450);
    }),
  );
}

/** Dusk-gold panoramic skyline for the flagship back terrace windows. */
export function skylineTexture() {
  return cached("skyline-dusk", () =>
    canvas(1024, 512, (c) => {
      const bg = c.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0, "#141b2c");
      bg.addColorStop(0.55, "#2b354c");
      bg.addColorStop(0.85, "#6e5a47");
      bg.addColorStop(1, "#c49c6e");
      c.fillStyle = bg; c.fillRect(0, 0, 1024, 512);
      const r = rng(29);
      for (let i = 0; i < 48; i++) {
        const w = 18 + r() * 46, h = 70 + r() * 340, x = r() * 1024;
        c.fillStyle = `rgba(${18 + r() * 18},${20 + r() * 18},${28 + r() * 20},0.94)`;
        c.fillRect(x, 512 - h, w, h);
        c.fillStyle = "rgba(248,220,164,0.6)";
        for (let k = 0; k < h / 14; k++) if (r() > 0.58) c.fillRect(x + 4 + r() * Math.max(2, w - 10), 512 - h + k * 14, 3, 4);
      }
    }),
  );
}
