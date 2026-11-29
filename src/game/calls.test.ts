import { describe, expect, it } from "vitest";
import { IDLE, onSignal, formatDial, isValidNumber, type CallState } from "./calls";
import { pickClip } from "./emotes";
import { createPlayer } from "./sim";
import { mergeGallery } from "./nft-models";
import { FEATURED_NFT_URLS } from "./nft-data";

const friend = (id: string) => id === "f1";
describe("calls", () => {
  it("rings only for accepted friends", () => {
    const offer = { type: "offer" as const, callId: "c", from: "f1", fromName: "Ana", video: true, sdp: "x" };
    expect(onSignal(IDLE, offer, friend).phase).toBe("ringing");
    expect(onSignal(IDLE, { ...offer, from: "stranger" }, friend)).toBe(IDLE);
  });
  it("ignores signals from another call and ends on decline", () => {
    const s: CallState = { phase: "calling", peerId: "f1", peerName: "Ana", video: false, callId: "c" };
    expect(onSignal(s, { type: "decline", callId: "other", from: "f1" }, friend)).toBe(s);
    expect(onSignal(s, { type: "decline", callId: "c", from: "f1" }, friend).reason).toBe("Call declined");
  });
  it("formats 7-digit numbers", () => {
    expect(formatDial("4821937")).toBe("482-1937");
    expect(isValidNumber("482-1937")).toBe(true);
    expect(isValidNumber("48-1937")).toBe(false);
  });
});
describe("emotes", () => {
  it("movement overrides an emote", () => {
    const p = createPlayer(); p.emote = "dance";
    expect(pickClip(p)).toBe("dance");
    p.moving = 1; expect(pickClip(p)).toBe("walk");
  });
});
describe("gallery", () => {
  it("keeps every featured NFT even when OpenSea returns nothing", () => {
    expect(mergeGallery(FEATURED_NFT_URLS, {}, []).length).toBe(FEATURED_NFT_URLS.length);
  });
});
