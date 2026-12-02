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
  {
    id: "holomall", name: "HoloMall shop", desc: "Obsidian and gold store: display podiums, runway, screens and a live link to your shop", make: () => {
      const gold = "#d8b46a", obsidian = "#15141a";
      const objs: RoomObject[] = [o("floor", 0, -10, -0.3, { w: 30, d: 34, color: obsidian }), o("spawn", 0, 5)];
      objs.push(o("wall", -15, -10, 0, { w: 34, h: 8, rot: 1, color: "#1d1b22" }), o("wall", 15, -10, 0, { w: 34, h: 8, rot: 1, color: "#1d1b22" }), o("wall", 0, -27, 0, { w: 30, h: 8, color: "#1d1b22" }));
      objs.push(o("screen", 0, -26.6, 1.5, { w: 10, h: 3.5, text: "HOLOMALL" }), o("platform", 0, -14, 0, { w: 4, d: 16, h: 0.35, color: gold }));
      [-9, 9].forEach((x) => [-2, -9, -16].forEach((z) => objs.push(o("platform", x, z, 0, { w: 2.4, d: 2.4, h: 0.8, color: "#2a2730" }), o("statue", x, z, 0.8, { color: x < 0 ? "#f2efe8" : "#121212" }), o("lamp", x + (x < 0 ? -3.6 : 3.6), z))));
      objs.push(o("webview", 14.6, -20, 0.6, { rot: 1, w: 5, h: 3, text: "https://memexcorp.printify.me" }), o("sofa", -5, 2), o("sofa", 5, 2), o("plant", -13, 4), o("plant", 13, 4));
      return { settings: { ...DEFAULT_SETTINGS, theme: "night" }, objects: objs };
    },
  },
  {
    id: "boutique", name: "Boutique", desc: "Bright marble boutique with mannequins, glass vitrines and your store page", make: () => {
      const objs: RoomObject[] = [o("floor", 0, -8, -0.3, { w: 24, d: 26, color: "#ece6db" }), o("spawn", 0, 4)];
      objs.push(o("wall", -12, -8, 0, { w: 26, h: 6, rot: 1, color: "#f6f1e7" }), o("wall", 12, -8, 0, { w: 26, h: 6, rot: 1, color: "#f6f1e7" }), o("wall", 0, -21, 0, { w: 24, h: 6, color: "#f6f1e7" }));
      objs.push(o("screen", 0, -20.6, 1.2, { w: 7, h: 2.4, text: "BOUTIQUE" }));
      [-6, -2, 2, 6].forEach((x, i) => objs.push(o("platform", x, -15, 0, { w: 2, d: 2, h: 0.4, color: "#d9c79c" }), o("statue", x, -15, 0.4, { color: i % 2 ? "#1a1a1a" : "#f4f1ea" })));
      [-8, 8].forEach((x) => objs.push(o("glass", x, -6, 0, { w: 5, h: 1.2, d: 1.2 }), o("pillar", x, 0, 0, { h: 6, color: "#e6dcc6" }), o("plant", x, 3)));
      objs.push(o("webview", -11.6, -12, 0.6, { rot: 1, w: 5, h: 3, text: "https://memexcorp.printify.me" }), o("lamp", 0, -4), o("sofa", 0, -9));
      return { settings: { ...DEFAULT_SETTINGS, theme: "noon" }, objects: objs };
    },
  },
  {
    id: "infinity", name: "Infinity NFT gallery", desc: "Endless dark gallery: lit NFT pedestals, framed screens and your live wallet gallery", make: () => {
      const objs: RoomObject[] = [o("floor", 0, -20, -0.3, { w: 18, d: 56, color: "#0b0b0e" }), o("spawn", 0, 6)];
      objs.push(o("wall", -9, -20, 0, { w: 56, h: 7, rot: 1, color: "#141418" }), o("wall", 9, -20, 0, { w: 56, h: 7, rot: 1, color: "#141418" }), o("wall", 0, -48, 0, { w: 18, h: 7, color: "#141418" }));
      objs.push(o("screen", 0, -47.6, 1.4, { w: 9, h: 3.2, text: "INFINITY" }));
      const urls = FEATURED_NFT_URLS.filter((u) => FEATURED_MODELS[u]).slice(0, 8);
      urls.forEach((url, i) => { const x = i % 2 ? 4.5 : -4.5, z = -2 - Math.floor(i / 2) * 10; objs.push(o("platform", x, z, 0, { w: 2.6, d: 2.6, h: 0.5, color: "#1f1d24" }), o("nft", x, z, 0.5, { model: FEATURED_MODELS[url] ?? "", text: url, nftName: `Infinity #${i + 1}` }), o("lamp", x, z + 2)); });
      [-6, -16, -26, -36].forEach((z, i) => objs.push(o("screen", i % 2 ? 8.6 : -8.6, z, 1.6, { rot: 1, w: 4, h: 2.4, text: "NFT" })));
      objs.push(o("webview", 0, -40, 0.6, { w: 6, h: 3.4, text: "https://opensea.io" }), o("sofa", 0, -30));
      return { settings: { ...DEFAULT_SETTINGS, theme: "night" }, objects: objs };
    },
  },
];
