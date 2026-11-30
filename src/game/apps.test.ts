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

  it("does not invent a Lovable address for a Vercel-only app", () => {
    const app = named("XMapverse");
    expect(appUrl(app, "lovable")).toBeNull();
    expect(appUrl(app, "vercel")).toBe("https://xmapverse.vercel.app/");
  });

  it("uses only public HTTPS deployments", () => {
    for (const app of APPS) {
      for (const url of [app.url, app.vercelUrl]) {
        if (url) expect(new URL(url).protocol).toBe("https:");
      }
    }
  });
});
