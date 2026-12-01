import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkableUrl, frameAllowed } from "./embed";

/** Reports whether an app tab URL can be shown in a frame. Unknown results count as embeddable. */
export const checkEmbed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ url: z.string().url().max(2000) }).parse(d))
  .handler(async ({ data }): Promise<{ embeddable: boolean }> => {
    const u = checkableUrl(data.url);
    if (!u) return { embeddable: true };
    try {
      let target = u;
      for (let hop = 0; hop < 4; hop++) {
        const r = await fetch(target, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(6000), headers: { accept: "text/html" } });
        const loc = r.headers.get("location");
        if (r.status >= 300 && r.status < 400 && loc) {
          const next = checkableUrl(new URL(loc, target).toString());
          if (!next) return { embeddable: true };
          target = next; continue;
        }
        void r.body?.cancel();
        return { embeddable: frameAllowed(r.headers.get("x-frame-options"), r.headers.get("content-security-policy")) };
      }
    } catch { /* Network trouble: let the frame try. */ }
    return { embeddable: true };
  });
