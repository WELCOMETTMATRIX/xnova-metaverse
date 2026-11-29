// Tiny synthesized sound effects (no downloads).
let ctx: AudioContext | null = null;
function tone(freqs: number[], dur = 0.12, type: OscillatorType = "triangle", vol = 0.12) {
  try {
    ctx ??= new AudioContext();
    const c = ctx;
    freqs.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      const t = c.currentTime + i * dur * 0.8;
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
    });
  } catch { /* audio unavailable */ }
}
export const sfx = {
  coin: () => tone([988, 1319], 0.09, "square", 0.06),
  jump: () => tone([330, 660], 0.1, "sine"),
  death: () => tone([300, 180, 90], 0.14, "sawtooth", 0.07),
  win: () => tone([523, 659, 784, 1047], 0.16),
  checkpoint: () => tone([660, 880], 0.1),
  lose: () => tone([400, 300, 200], 0.2, "sine"),
  portal: () => tone([440, 880], 0.15, "sine"),
  transform: () => tone([392, 587, 784, 1175], 0.09, "sine", 0.08),
};
