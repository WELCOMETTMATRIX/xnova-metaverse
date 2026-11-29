import { describe, expect, it } from "vitest";
import { checkableUrl, frameAllowed } from "./embed";
import { STORE_URL, toStoreProduct } from "./printify";
import { nextRoomLighting, roomLighting, parseViewPreferences } from "./view-preferences";
import { TEMPLATES } from "./templates";
import { parseRoomData } from "./rooms";

describe("app tabs", () => {
  it("detects sites that refuse to be embedded", () => {
    expect(frameAllowed("DENY", null)).toBe(false);
    expect(frameAllowed("SAMEORIGIN", null)).toBe(false);
    expect(frameAllowed(null, "frame-ancestors 'self' https://printify.com")).toBe(false);
    expect(frameAllowed(null, "default-src 'self'; frame-ancestors *")).toBe(true);
    expect(frameAllowed(null, "default-src 'self'")).toBe(true);
  });
  it("never checks private or non-https addresses", () => {
    expect(checkableUrl("http://example.com")).toBeNull();
    expect(checkableUrl("https://localhost/x")).toBeNull();
    expect(checkableUrl("https://169.254.169.254/latest")).toBeNull();
    expect(checkableUrl("https://opensea.io/collection/memexcorp")?.hostname).toBe("opensea.io");
  });
});

describe("plaza store", () => {
  it("keeps visible products with a photo and the default enabled price", () => {
    const p = toStoreProduct({ id: "a", title: "Hoodie", visible: true, images: [{ src: "https://images-api.printify.com/x.jpg", is_default: true }], variants: [{ price: 10076, is_enabled: false }, { price: 10503, is_enabled: true, is_default: true }], external: { handle: "https://memexcorp.printify.me/product/31724917" } });
    expect(p).toEqual({ id: "a", title: "Hoodie", image: "https://images-api.printify.com/x.jpg", price: "$105.03", url: "https://memexcorp.printify.me/product/31724917" });
  });
  it("skips hidden products and keeps links on the Memexcorp store", () => {
    expect(toStoreProduct({ id: "b", visible: false, images: [{ src: "https://x/y.jpg" }] })).toBeNull();
    expect(toStoreProduct({ id: "c", images: [{ src: "https://x/y.jpg" }], external: { handle: "https://evil.example/p" } })?.url).toBe(STORE_URL);
  });
});

describe("personal lighting", () => {
  it("uses the room's lighting until the player picks their own", () => {
    expect(roomLighting("room", "night")).toBe("night");
    expect(roomLighting("noon", "night")).toBe("noon");
    expect(nextRoomLighting("room")).toBe("dusk");
    expect(nextRoomLighting("studio")).toBe("room");
    expect(parseViewPreferences({ roomTheme: "bogus", quality: "ultra" })).toEqual({ theme: "dusk", quality: "balanced", roomTheme: "room" });
  });
});

describe("museum template", () => {
  it("builds a valid room with 3D NFT pedestals and a spawn", () => {
    const t = TEMPLATES.find((x) => x.id === "museum");
    if (!t) throw new Error("museum template missing");
    const data = parseRoomData(t.make());
    expect(data.objects.filter((o) => o.type === "nft" && o.model).length).toBeGreaterThanOrEqual(4);
    expect(data.objects.some((o) => o.type === "spawn")).toBe(true);
  });
});
