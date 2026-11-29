import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Product } from "./boutique-types";
import { listProducts, listShops } from "./boutique-printify.server";

const token = z.string().trim().min(20, "That token looks too short").max(4000);

export const getPrintifyShops = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }): Promise<{ shops: { id: string; title: string; channel: string }[]; error?: string }> => {
    try {
      return { shops: await listShops(data.token) };
    } catch (e) {
      return { shops: [], error: e instanceof Error ? e.message : "Could not reach Printify." };
    }
  });

export const getPrintifyProducts = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, shopId: z.string().trim().regex(/^\d{1,20}$/, "Invalid shop") }).parse(d))
  .handler(async ({ data }): Promise<{ products: Product[]; error?: string }> => {
    try {
      return { products: await listProducts(data.token, data.shopId) };
    } catch (e) {
      return { products: [], error: e instanceof Error ? e.message : "Could not reach Printify." };
    }
  });
