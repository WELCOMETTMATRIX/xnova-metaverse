import { createFileRoute } from "@tanstack/react-router";

// Same-origin image proxy for WAX/IPFS art: the upstream resizer sends no CORS
// header, which WebGL textures need. Only IPFS content ids are accepted.
const CID = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,})(\/[\w.\-]+)?$/;

export const Route = createFileRoute("/api/img")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("ipfs") ?? "";
        if (!CID.test(id)) return new Response("Bad id", { status: 400 });
        const r = await fetch(`https://resizer.atomichub.io/images/v1/preview?ipfs=${encodeURIComponent(id)}&size=370`);
        if (!r.ok || !r.body) return new Response("Not found", { status: 404 });
        return new Response(r.body, {
          headers: {
            "content-type": r.headers.get("content-type") ?? "image/webp",
            "cache-control": "public, max-age=604800, immutable",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});
