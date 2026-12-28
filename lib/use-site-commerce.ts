"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { isPortfolioCvSite } from "@/lib/portfolio-cv";

/** What a site sells (product catalog or restaurant menu); otherwise whether it
 *  is a personal portfolio, or neither. */
export type SiteCommerce = "catalog" | "menu" | "portfolio" | "none";

// Stale-while-revalidate: navigating between dashboard tabs shows the last known
// answer immediately and refreshes it in the background.
const cache = new Map<string, SiteCommerce>();

export function commerceFromContent(content: any, designToken?: any): SiteCommerce {
  if (content && typeof content === "object") {
    if (content.catalog) return "catalog";
    if (content.menu) return "menu";
  }
  return isPortfolioCvSite(designToken) ? "portfolio" : "none";
}

/** `null` while unknown (first load, not cached yet). */
export function useSiteCommerce(siteId: number | string, enabled = true): SiteCommerce | null {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const key = `${activeTenantId ?? ""}:${siteId}`;
  const [value, setValue] = useState<SiteCommerce | null>(() => cache.get(key) ?? null);

  useEffect(() => {
    if (!enabled || !token || !activeTenantId) return;
    let cancelled = false;
    // Re-sync from the cache when the site/tenant changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(cache.get(key) ?? null);
    request<any>(`/sites/${siteId}/content`, { headers: { "X-Tenant-ID": String(activeTenantId) } }, token)
      .then((res) => {
        const v = commerceFromContent(res.data?.content, res.data?.design_token);
        cache.set(key, v);
        if (!cancelled) setValue(v);
      })
      .catch(() => {
        // Keep whatever we knew; on a cold failure the commerce tabs stay hidden.
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, token, activeTenantId, siteId, key]);

  return value;
}
