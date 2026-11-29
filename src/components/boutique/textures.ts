import * as THREE from "three";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const cache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = make();
  cache.set(key, t);
  return t;
}

export function marble(kind: "black" | "white", repeat = 1) {
  return cached(`marble-${kind}-${repeat}`, () => {
    const size = 1024;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d")!;
    const r = rng(kind === "black" ? 7 : 11);
    g.fillStyle = kind === "black" ? "#0b0b0d" : "#e9e5de";
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = kind === "black" ? `rgba(40,40,48,${r() * 0.25})` : `rgba(200,195,185,${r() * 0.2})`;
      g.beginPath();
      g.arc(r() * size, r() * size, 60 + r() * 260, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 26; i++) {
      let x = r() * size, y = r() * size;
      const a = r() * Math.PI * 2;
      g.strokeStyle = kind === "black" ? `rgba(225,220,210,${0.08 + r() * 0.35})` : `rgba(90,85,80,${0.08 + r() * 0.3})`;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 40; k++) {
        x += Math.cos(a + (r() - 0.5) * 1.6) * 18;
        y += Math.sin(a + (r() - 0.5) * 1.6) * 18;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    const t = tex(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    return t;
  });
}

export function logoTexture() {
  return cached("logo", () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1024, 1024);
    const grad = g.createLinearGradient(0, 200, 0, 700);
    grad.addColorStop(0, "#fff3d4");
    grad.addColorStop(1, "#c9a45c");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(512, 180);
    g.lineTo(700, 560);
    g.lineTo(630, 560);
    g.lineTo(512, 320);
    g.lineTo(394, 560);
    g.lineTo(324, 560);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(512, 470);
    g.lineTo(552, 540);
    g.lineTo(472, 540);
    g.closePath();
    g.fill();
    g.textAlign = "center";
    g.font = "500 96px 'Cinzel', serif";
    g.fillText("ANOMALYXIS", 512, 730);
    g.font = "400 46px 'Cinzel', serif";
    g.fillText("F A S H I O N", 512, 810);
    return tex(c);
  });
}

export function screenTexture(variant: "a" | "b") {
  return cached(`screen-${variant}`, () => {
    const c = document.createElement("canvas");
    c.width = 1536;
    c.height = 768;
    const g = c.getContext("2d")!;
    const bg = g.createLinearGradient(0, 0, 1536, 768);
    bg.addColorStop(0, variant === "a" ? "#1d2a44" : "#0f1626");
    bg.addColorStop(1, variant === "a" ? "#a9bbd8" : "#6f86b2");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1536, 768);
    const r = rng(variant === "a" ? 3 : 5);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.12})`;
      g.fillRect(r() * 1536, 0, 2 + r() * 8, 768);
    }
    // silhouette
    const cx = variant === "a" ? 1050 : 480;
    g.fillStyle = "#07080b";
    g.beginPath();
    g.ellipse(cx, 300, 120, 150, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(cx - 360, 768);
    g.quadraticCurveTo(cx - 300, 470, cx - 80, 440);
    g.lineTo(cx + 80, 440);
    g.quadraticCurveTo(cx + 300, 470, cx + 360, 768);
    g.fill();
    g.fillStyle = "#111";
    g.fillRect(cx - 115, 270, 230, 46);
    const vg = g.createLinearGradient(cx - 115, 270, cx + 115, 316);
    vg.addColorStop(0, "#5ab0ff");
    vg.addColorStop(1, "#d8f0ff");
    g.fillStyle = vg;
    g.fillRect(cx - 105, 276, 95, 34);
    g.fillRect(cx + 10, 276, 95, 34);
    g.fillStyle = "#f3efe6";
    g.textAlign = variant === "a" ? "left" : "right";
    const tx = variant === "a" ? 110 : 1430;
    g.font = "500 92px 'Cinzel', serif";
    g.fillText("ANOMALYXIS", tx, 560);
    g.font = "400 40px 'Cinzel', serif";
    g.fillText("B E Y O N D   F A S H I O N", tx, 630);
    const t = tex(c);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = -1;
    return t;
  });
}

export function signTexture() {
  return cached("sign", () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 1024;
    const g = c.getContext("2d")!;
    g.fillStyle = "#08080a";
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = "#efe7d4";
    g.font = "500 44px 'Cinzel', serif";
    ["COLLECTIONS", "MEN", "WOMEN", "ACCESSORIES", "ATELIER", "PRIVATE SALON"].forEach((s, i) => g.fillText(s, 60, 200 + i * 110));
    return tex(c);
  });
}

export function skylineTexture() {
  return cached("sky", () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const g = c.getContext("2d")!;
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#3d5d8f");
    bg.addColorStop(1, "#cfdcec");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 512);
    const r = rng(9);
    for (let i = 0; i < 46; i++) {
      const w = 20 + r() * 50, h = 80 + r() * 380, x = r() * 1024;
      g.fillStyle = `rgba(${30 + r() * 30},${45 + r() * 30},${70 + r() * 40},0.92)`;
      g.fillRect(x, 512 - h, w, h);
      g.fillStyle = "rgba(255,230,170,0.5)";
      for (let k = 0; k < h / 14; k++) if (r() > 0.6) g.fillRect(x + 3 + r() * (w - 6), 512 - h + k * 14, 3, 5);
    }
    return tex(c);
  });
}
