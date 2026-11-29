// Shared per-frame input, written by DOM listeners and read in useFrame.
export const input = {
  keys: new Set<string>(),
  joy: { x: 0, y: 0 },
  yaw: 0,
  pitch: 0.28,
  dist: 6.5,
  jump: false,
  first: false,
  enabled: true,
};

export function readMove() {
  const k = input.keys;
  let fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - input.joy.y;
  let right = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + input.joy.x;
  const pad = readPad();
  if (pad && pad.mapping === "standard") {
    const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
    if (Math.hypot(ax, ay) > 0.16) { right += ax; fwd -= ay; }
    const rx = pad.axes[2] ?? 0, ry = pad.axes[3] ?? 0;
    if (Math.abs(rx) > 0.16) input.yaw -= rx * 0.04;
    if (Math.abs(ry) > 0.16) input.pitch = clampPitch(input.pitch + ry * 0.03);
    if (pad.buttons[0]?.pressed) input.jump = true;
  }
  const active = typeof document !== "undefined" ? document.activeElement : null;
  const editing = active instanceof HTMLElement && (active.matches("input, textarea, select, iframe") || active.isContentEditable);
  if (!input.enabled || editing) { fwd = 0; right = 0; }
  const jump = input.enabled && !editing && (input.jump || k.has("Space"));
  input.jump = false;
  return { fwd, right, sprint: k.has("ShiftLeft") || k.has("ShiftRight"), jump };
}

// Embedded previews may forbid the Gamepad API and throw on every call; disable it after the first failure.
let padsAllowed = true;
function readPad(): Gamepad | null {
  if (!padsAllowed || typeof navigator === "undefined" || !navigator.getGamepads) return null;
  try { return navigator.getGamepads()[0] ?? null; } catch { padsAllowed = false; return null; }
}

export const clampPitch = (p: number) => Math.max(-0.5, Math.min(1.2, p));

const typing = (e: Event) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
};

/** Attaches keyboard and drag-look listeners. Returns a cleanup. */
export function attachInput(el: HTMLElement): () => void {
  const down = (e: KeyboardEvent) => { if (typing(e)) return; input.keys.add(e.code); if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault(); };
  const up = (e: KeyboardEvent) => input.keys.delete(e.code);
  const blur = () => { input.keys.clear(); input.joy.x = 0; input.joy.y = 0; input.jump = false; };
  let dragging = false, lx = 0, ly = 0, pid = -1;
  const pd = (e: PointerEvent) => { dragging = true; pid = e.pointerId; lx = e.clientX; ly = e.clientY; };
  const pm = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pid) return;
    input.yaw -= (e.clientX - lx) * 0.006;
    input.pitch = clampPitch(input.pitch + (e.clientY - ly) * 0.004);
    lx = e.clientX; ly = e.clientY;
  };
  const pu = (e: PointerEvent) => { if (e.pointerId === pid) dragging = false; };
  const wheel = (e: WheelEvent) => { input.dist = Math.max(2.5, Math.min(16, input.dist + e.deltaY * 0.01)); };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  el.addEventListener("pointerdown", pd);
  window.addEventListener("pointermove", pm);
  window.addEventListener("pointerup", pu);
  el.addEventListener("wheel", wheel, { passive: true });
  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
    el.removeEventListener("pointerdown", pd);
    window.removeEventListener("pointermove", pm);
    window.removeEventListener("pointerup", pu);
    el.removeEventListener("wheel", wheel);
    input.keys.clear();
  };
}
