import { FEATURED_MODELS } from "./nft-models";
import { FEATURED_NFT_URLS } from "./nft-data";
import { makeObject, starterRoom, DEFAULT_SETTINGS, type RoomData, type RoomObject } from "./rooms";

const o = (t: Parameters<typeof makeObject>[0], x: number, z: number, y = 0, extra: Partial<RoomObject> = {}): RoomObject => ({ ...makeObject(t, x, z, y), ...extra });

export const TEMPLATES: { id: string; name: string; desc: string; make: () => RoomData }[] = [
  { id: "blank", name: "Blank plot", desc: "Empty floor and a spawn point", make: () => ({ settings: { ...DEFAULT_SETTINGS, theme: "studio" }, objects: [o("floor", 0, 0, -0.3, { w: 30, d: 30, color: "#5d6168" }), o("spawn", 0, 10)] }) },
  { id: "lounge", name: "Sky lounge", desc: "Hang-out room with screen and sofas", make: starterRoom },
  {
    id: "obby", name: "Parkour run", desc: "Platforms, coins, hazards and a finish", make: () => {
      const objs: RoomObject[] = [o("floor", 0, 0, -0.3, { w: 10, d: 10 }), o("spawn", 0, 2)];
      for (let i = 0; i < 8; i++) {
        const z = -8 - i * 4.5, x = Math.sin(i * 1.3) * 4, y = i * 0.6;
        objs.push(o("platform", x, z, y, i === 4 ? { move: 3 } : {}));
        objs.push(o("coin", x, z, y + 0.6));
        if (i === 3) objs.push(o("checkpoint", x, z, y + 0.4));
      }
      objs.push(o("jumppad", Math.sin(8 * 1.3) * 4, -44, 4.4));
      objs.push(o("platform", 0, -52, 7, { w: 6, d: 6, color: "#47d18c" }));
      objs.push(o("goal", 0, -52, 7.4));
      objs.push(o("hazard", 0, -20, -6, { w: 60, d: 80, h: 0.3 }));
      return { settings: { theme: "dusk", timeLimit: 90, requireAllCoins: false }, objects: objs };
    },
  },
  {
    id: "gallery", name: "Art gallery", desc: "Glass pavilion with pillars and statues", make: () => ({
      settings: { ...DEFAULT_SETTINGS, theme: "noon" },
      objects: [
        o("floor", 0, 0, -0.3, { w: 28, d: 20, color: "#e9e4d8" }), o("spawn", 0, 7),
        o("glass", 0, -10, 0, { w: 28 }), o("glass", -14, 0, 0, { w: 20, rot: 1 }), o("glass", 14, 0, 0, { w: 20, rot: 1 }),
        ...[-9, -3, 3, 9].map((x) => o("pillar", x, -6)),
        o("statue", -6, 0), o("statue", 6, 0, 0, { color: "#8fb3c9" }),
        o("screen", 0, -9.6, 0.4, { text: "XNOVA GALLERY" }), o("plant", -12, 8), o("plant", 12, 8),
      ],
    }),
  },
  {
    id: "museum", name: "Memexcorp museum", desc: "Marble hall with 3D NFT pedestals, lamps and a live webview", make: () => {
      const objs: RoomObject[] = [o("floor", 0, -14, -0.3, { w: 20, d: 44, color: "#1c1b20" }), o("spawn", 0, 5)];
      objs.push(o("wall", -10, -14, 0, { w: 44, h: 7, rot: 1, color: "#e7e0d2" }), o("wall", 10, -14, 0, { w: 44, h: 7, rot: 1, color: "#e7e0d2" }), o("wall", 0, -36, 0, { w: 20, h: 7, color: "#e7e0d2" }));
      objs.push(o("screen", 0, -35.6, 1.2, { w: 8, h: 3, text: "MEMEXCORP MUSEUM" }));
      const urls = FEATURED_NFT_URLS.filter((u) => FEATURED_MODELS[u]).slice(0, 6);
      urls.forEach((url, i) => {
        const x = i % 2 ? 5.5 : -5.5, z = -4 - Math.floor(i / 2) * 9;
        objs.push(o("platform", x, z, 0, { w: 3, d: 3, h: 0.6, color: "#2a2830" }), o("nft", x, z, 0.6, { model: FEATURED_MODELS[url] ?? "", text: url, nftName: `Memexcorp #${i + 1}` }), o("lamp", x + (x > 0 ? 2.6 : -2.6), z + 1.5));
      });
      [-2, -11, -20, -29].forEach((z) => { objs.push(o("pillar", -8.6, z, 0, { h: 7 }), o("pillar", 8.6, z, 0, { h: 7 })); });
      objs.push(o("webview", -9.6, -32, 0.6, { rot: 1, w: 5, h: 3, text: "https://opensea.io/collection/memexcorp" }), o("sofa", 0, -24), o("plant", -8, 6), o("plant", 8, 6));
      return { settings: { ...DEFAULT_SETTINGS, theme: "night" }, objects: objs };
    },
  },
];
