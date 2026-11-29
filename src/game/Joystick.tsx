import { useRef, useState } from "react";
import { input } from "./input";

/** Touch joystick plus jump button, shown on coarse pointers. */
export default function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const move = (cx: number, cy: number) => {
    const r = base.current?.getBoundingClientRect();
    if (!r) return;
    let x = (cx - r.left - r.width / 2) / (r.width / 2), y = (cy - r.top - r.height / 2) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    input.joy.x = x; input.joy.y = y; setKnob({ x, y });
  };
  const end = () => { input.joy.x = 0; input.joy.y = 0; setKnob({ x: 0, y: 0 }); };
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden justify-between p-6 [@media(pointer:coarse)]:flex">
      <div ref={base} className="glass pointer-events-auto relative size-32 touch-none rounded-full" onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX, e.clientY); }} onPointerMove={(e) => e.buttons && move(e.clientX, e.clientY)} onPointerUp={end} onPointerCancel={end}>
        <div className="absolute left-1/2 top-1/2 size-12 rounded-full bg-primary/80" style={{ transform: `translate(calc(-50% + ${knob.x * 40}px), calc(-50% + ${knob.y * 40}px))` }} />
      </div>
      <button className="glass pointer-events-auto size-20 self-end rounded-full font-display text-sm font-bold" onPointerDown={(e) => { e.stopPropagation(); input.jump = true; }}>JUMP</button>
    </div>
  );
}
