import * as THREE from "three";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function marbleTexture(): THREE.CanvasTexture {
  const { c, ctx } = canvas(1024, 1024);
  const r = rand(7);
  ctx.fillStyle = "#121114";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
    ctx.fillRect(r() * 1024, r() * 1024, 2, 2);
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(${200 + r() * 55},${190 + r() * 50},${170 + r() * 40},${0.05 + r() * 0.18})`;
    ctx.lineWidth = 0.6 + r() * 2.2;
    ctx.beginPath();
    let x = r() * 1024, y = r() * 1024;
    ctx.moveTo(x, y);
    for (let k = 0; k < 8; k++) {
      x += (r() - 0.5) * 300;
      y += (r() - 0.3) * 260;
      ctx.quadraticCurveTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 120, x, y);
    }
    ctx.stroke();
  }
  // tile seams
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function plasterTexture(base: string): THREE.CanvasTexture {
  const { c, ctx } = canvas(512, 512);
  const r = rand(3);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    const v = r() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${r() * 0.04})`;
    ctx.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function glowTexture(): THREE.CanvasTexture {
  const { c, ctx } = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 70, 4, 128, 140, 150);
  g.addColorStop(0, "rgba(255,226,180,0.85)");
  g.addColorStop(0.45, "rgba(255,206,150,0.28)");
  g.addColorStop(1, "rgba(255,200,140,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export function labelTexture(title: string, sub: string, w = 1024, h = 300): THREE.CanvasTexture {
  const { c, ctx } = canvas(w, h);
  ctx.fillStyle = "#f1ebe0";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1b1814";
  ctx.textBaseline = "middle";
  let size = 78;
  ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`;
  while (ctx.measureText(title).width > w - 80 && size > 30) {
    size -= 4;
    ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`;
  }
  ctx.fillText(title, 40, h * 0.4);
  ctx.fillStyle = "#7a6a4c";
  ctx.font = `500 38px Manrope, Arial, sans-serif`;
  ctx.fillText(sub, 40, h * 0.76);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export type BannerLine = { text: string; size: number; color: string; kind: "serif" | "sans" };

export function bannerTexture(lines: BannerLine[], w = 2048, h = 512): THREE.CanvasTexture {
  const { c, ctx } = canvas(w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const total = lines.reduce((s, l) => s + l.size * 1.3, 0);
  let y = (h - total) / 2;
  for (const l of lines) {
    ctx.font = l.kind === "serif" ? `600 ${l.size}px "Cormorant Garamond", Georgia, serif` : `600 ${l.size}px Manrope, Arial, sans-serif`;
    ctx.fillStyle = l.color;
    y += (l.size * 1.3) / 2;
    ctx.fillText(l.text, w / 2, y);
    y += (l.size * 1.3) / 2;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
