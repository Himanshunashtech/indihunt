import { cache } from "react";
import { getProductById } from "@/lib/supabase";
import { cached } from "@/lib/cache";

// Request-level + cross-request L1/Redis deduplication (null 404s are never cached by `cached`)
export const getProductCached = cache(async (id: string) => {
  const cleanId = (id || "").toLowerCase().trim();
  if (!cleanId) return null;
  return cached(`product:detail:v4:${cleanId}`, 300, () => getProductById(cleanId));
});

