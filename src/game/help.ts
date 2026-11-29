export const HELP_TIPS = [
  "Hi, I'm NOVA! Press P to open your phone, then 🎩 Hats & Glasses to dress up.",
  "Walk into the gold doors and press E to visit the HoloMall or the Boutique.",
  "Change between the boy, the girl and the robot in the phone's Character app.",
  "Press 1-6 to dance and emote. Other citizens see it live.",
  "Build your own world in the Creator Hub. The HoloMall and Boutique are templates you can start from.",
  "Press T to change your own lighting and V to switch camera.",
  "Watch the avenues: cars drive around the plaza all day.",
];
/** Next tip index, never the same one twice in a row. */
export function pickTip(prev: number, r: () => number = Math.random) {
  if (HELP_TIPS.length < 2) return 0;
  let i = Math.floor(r() * HELP_TIPS.length) % HELP_TIPS.length;
  if (i === prev) i = (i + 1) % HELP_TIPS.length;
  return i;
}
