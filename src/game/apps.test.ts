import { describe, expect, it } from "vitest";
import { APPS, appUrl } from "./apps";

const named = (name: string) => {
  const app = APPS.find((a) => a.name === name);
  if (!app) throw new Error(`${name} is missing from the app directory`);
  return app;
};

describe("XNOVA app directory", () => {
  it("opens Notes 3D on the exact Lovable and Vercel deployments", () => {
    const app = named("Notes 3D");
    expect(appUrl(app, "lovable")).toBe("https://mindgarden-note.lovable.app");
    expect(appUrl(app, "vercel")).toBe("https://mindgarden-note.vercel.app");
  });

  it("opens Memexcorp Comicverse on Vercel without replacing its Lovable address", () => {
    const app = named("Memexcorp");
    expect(appUrl(app, "vercel")).toBe("https://memexcorp-comicverse.vercel.app");
    expect(appUrl(app, "lovable")).toBe("https://memexcorp-comic.lovable.app/");
  });

  it("does not invent a Vercel address for a Lovable-only app", () => {
    expect(appUrl(named("Website I"), "vercel")).toBeNull();
  });

  it("opens the XNOVA documentation deployment", () => {
    expect(appUrl(named("Documentation"), "lovable")).toBe("https://xnov-docu.lovable.app");
  });

  it("opens the XNOVA AI deployment", () => {
    expect(appUrl(named("XNOVA AI"), "lovable")).toBe("https://loy-ai.lovable.app");
  });

  it("opens V Chess from the phone", () => {
    expect(appUrl(named("V Chess"), "lovable")).toBe("https://vchess.lovable.app");
  });

  it("uses only the new Stream X deployment", () => {
    const app = named("Stream X");
    expect(appUrl(app, "lovable")).toBe("https://xtik.lovable.app");
    expect(appUrl(app, "vercel")).toBeNull();
  });

  it("uses only the new NFT World Pack deployment", () => {
    const app = named("NFT World Pack");
    expect(appUrl(app, "lovable")).toBe("https://pack-verse.lovable.app");
    expect(appUrl(app, "vercel")).toBeNull();
  });

  it("no longer lists Mapverse", () => { expect(APPS.some((a) => /mapverse/i.test(a.name))).toBe(false); });

  it("uses only public HTTPS deployments", () => {
    for (const app of APPS) {
      for (const url of [app.url, app.vercelUrl]) {
        if (url) expect(new URL(url).protocol).toBe("https:");
      }
    }
  });
});
