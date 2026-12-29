"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { isPortfolioCvSite } from "@/lib/portfolio-cv";

/** What a site sells (product catalog or restaurant menu), if anything. */
export type SiteCommerce = "catalog" | "menu" | "none";

/** Selling and having a portfolio are independent: a site can do both. */
export interface SiteFeatures {
  commerce: SiteCommerce;
  portfolio: boolean;
}

// Stale-while-revalidate: navigating between dashboard tabs shows the last known
// answer immediately and refreshes it in the background.
const cache = new Map<string, SiteFeatures>();
const listeners = new Set<() => void>();

/** Ask every mounted hook to read the site again (e.g. after its type changed). */
export function refreshSiteCommerce() {
  listeners.forEach((listener) => listener());
}

export function commerceFromContent(content: any): SiteCommerce {
  if (content && typeof content === "object") {
    if (content.catalog) return "catalog";
    if (content.menu) return "menu";
  }
  return "none";
}

/** `hasPortfolio` comes from the API; an older API falls back to the design token. */
export function featuresFromSite(content: any, designToken?: any, hasPortfolio?: boolean): SiteFeatures {
  return {
    commerce: commerceFromContent(content),
    portfolio: hasPortfolio ?? isPortfolioCvSite(designToken),
  };
}

/** `null` while unknown (first load, not cached yet). */
export function useSiteCommerce(siteId: number | string, enabled = true): SiteFeatures | null {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const key = `${activeTenantId ?? ""}:${siteId}`;
  const [value, setValue] = useState<SiteFeatures | null>(() => cache.get(key) ?? null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const listener = () => setRevision((n) => n + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !token || !activeTenantId) return;
    let cancelled = false;
    // Re-sync from the cache when the site/tenant changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(cache.get(key) ?? null);
    request<any>(`/sites/${siteId}/content`, { headers: { "X-Tenant-ID": String(activeTenantId) } }, token)
      .then((res) => {
        const v = featuresFromSite(res.data?.content, res.data?.design_token, res.data?.has_portfolio);
        cache.set(key, v);
        if (!cancelled) setValue(v);
      })
      .catch(() => {
        // Keep whatever we knew; on a cold failure the commerce tabs stay hidden.
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, token, activeTenantId, siteId, key, revision]);

  return value;
}
