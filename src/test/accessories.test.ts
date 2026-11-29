import { describe, expect, it } from "vitest";
import { normalizeLook } from "@/game/citizen";
import { GLASSES, HATS, surprise } from "@/game/accessories";
import { pickTip } from "@/game/help";
import { TEMPLATES } from "@/game/templates";

describe("hats and glasses", () => {
  it("keeps valid gear in the shared look and drops unknown values", () => {
    expect(normalizeLook({ hat: "crown", glasses: "shades", hatColor: "#c0392b" })).toMatchObject({ hat: "crown", glasses: "shades", hatColor: "#c0392b" });
    const bad = normalizeLook({ hat: "rocket", glasses: "x", hatColor: "red" });
    expect(bad.hat).toBeUndefined(); expect(bad.glasses).toBeUndefined(); expect(bad.hatColor).toBeUndefined();
  });
  it("surprise me always puts a hat on", () => {
    for (const v of [0, 0.3, 0.99]) { const s = surprise(() => v); expect(s.hat).not.toBe("none"); expect(HATS.some((h) => h.id === s.hat)).toBe(true); expect(GLASSES.some((g) => g.id === s.glasses)).toBe(true); }
  });
  it("never repeats the same tip twice in a row", () => { expect(pickTip(0, () => 0)).not.toBe(0); });
});

describe("shop templates", () => {
  it("HoloMall and Boutique can be used to create rooms", () => {
    for (const id of ["holomall", "boutique"]) { const t = TEMPLATES.find((x) => x.id === id); expect(t).toBeDefined(); expect(t!.make().objects.some((o) => o.type === "spawn")).toBe(true); }
  });
});
