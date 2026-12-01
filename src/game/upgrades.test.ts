import { afterEach, describe, expect, it } from "vitest";
import { MAX_CITIZENS, NET_INTERVAL, netInterval, normalizeLook, validUsername } from "./citizen";
import { browser, safeWebUrl } from "./browser-store";
import { FEATURED_NFT_URLS } from "./nft-data";
import { nftLocation, modelUrl } from "./nft";
import { FEATURED_MODELS } from "./nft-models";
import { clampPanel } from "./panel-layout";
import { makeObject, parseRoomData, solidsOf } from "./rooms";
import { input, readMove } from "./input";

afterEach(() => { input.keys.clear(); input.enabled = true; (document.activeElement as HTMLElement | null)?.blur(); });
describe("requested upgrades", () => {
  it("can keep at least four distinct apps open", () => {
    for (let i = 0; i < 4; i++) browser.openTab(`https://example.com/${i}`, `App ${i}`);
    expect(browser.snapshot().tabs).toHaveLength(4);
    const tab = browser.snapshot().tabs[0];
    if (!tab) throw new Error("First app missing");
    browser.navigate(tab.id, "https://example.com/changed");
    expect(browser.snapshot().tabs[0]?.url).toBe("https://example.com/changed");
  });
  it("supports both robot styles and persists the chosen color", () => {
    expect(normalizeLook({ robot_style: "classic", robot_color: "#123456" })).toEqual({ robot_style: "classic", robot_color: "#123456", character: "boy" });
    expect(normalizeLook({ robot_style: "nova", robot_color: "#abcdef" })).toEqual({ robot_style: "nova", robot_color: "#abcdef", character: "boy" });
  });
  it("allows a valid edited username", () => { expect(validUsername("Nova Citizen")).toBe(true); expect(validUsername(" ")).toBe(false); });
  it("retains all 21 uploaded NFT item references", () => { expect(FEATURED_NFT_URLS).toHaveLength(21); expect(FEATURED_NFT_URLS.every((u) => nftLocation(u) !== null)).toBe(true); });
  it("preserves webview links through room storage and collision", () => {
    const o = makeObject("webview", 2, 3);
    const room = parseRoomData({ objects: [{ ...o, text: "https://worlds.bueno.art/77q4rhuc/x24" }] });
    expect(room.objects[0]?.text).toBe("https://worlds.bueno.art/77q4rhuc/x24");
    expect(solidsOf(room.objects)[0]?.w).toBe(4);
  });
  it("preserves the actual NFT 3D file and item link in saved room data", () => {
    const url = FEATURED_NFT_URLS[0];
    if (!url) throw new Error("Missing featured NFT");
    const n = { ...makeObject("nft", 0, 0), model: "https://example.com/art.glb", text: url, nftName: "Memexcorp" };
    const r = parseRoomData({ objects: [n] });
    expect(r.objects[0]?.model).toBe("https://example.com/art.glb"); expect(r.objects[0]?.nftName).toBe("Memexcorp");
  });
  it("never treats NFT images or video as 3D files", () => {
    expect(modelUrl("https://example.com/nft.png")).toBe(""); expect(modelUrl("https://example.com/nft.mp4")).toBe("");
    expect(modelUrl("ipfs://bafy/model.glb")).toBe("https://ipfs.io/ipfs/bafy/model.glb");
  });
  it("retains twenty genuine featured models without inventing a model for the video-only NFT", () => {
    expect(Object.keys(FEATURED_MODELS)).toHaveLength(20);
    const video = FEATURED_NFT_URLS[2]; if (!video) throw new Error("Missing video NFT");
    expect(FEATURED_MODELS[video]).toBeUndefined();
  });
  it("bounds expanded panel sizes to the actual screen", () => {
    expect(clampPanel(1500, 1200, 855, 642)).toEqual({ width: 831, height: 618 });
    expect(clampPanel(1500, 1200, 390, 844)).toEqual({ width: 366, height: 820 });
  });
  it("admits 50 citizens and slows updates as sessions grow", () => { expect(MAX_CITIZENS).toBe(50); expect(netInterval(8)).toBe(NET_INTERVAL); expect(netInterval(50)).toBeGreaterThan(NET_INTERVAL); });
  it("resumes movement once a typing field is removed", () => {
    const field = document.createElement("input"); document.body.append(field); field.focus(); input.keys.add("KeyW");
    expect(readMove().fwd).toBe(0); field.remove(); expect(readMove().fwd).toBe(1);
  });
  it("rejects executable protocols in webviews", () => { expect(safeWebUrl("javascript:alert(1)")).toBeNull(); });
});