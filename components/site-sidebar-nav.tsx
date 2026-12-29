"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import { useSiteCommerce } from "@/lib/use-site-commerce";
import { siteNavItems, type SiteNavGroup } from "@/lib/site-navigation";
import { SitePortfolioToggle } from "@/components/site-portfolio-toggle";
import { SiteSalesSelect } from "@/components/site-sales-select";
import { getSiteDashboardUrl } from "@/lib/sqids";
import { tenantHost, tenantSiteUrl } from "@/lib/site-config";
import { cn } from "@/lib/utils";

interface SiteSummary {
  has_portfolio?: boolean;
  sales_mode?: string;
  id: number;
  name: string;
  subdomain: string;
  status: "draft" | "published";
}

const GROUPS: { id: SiteNavGroup; idText: string; enText: string }[] = [
  { id: "store", idText: "Toko", enText: "Store" },
  { id: "content", idText: "Konten", enText: "Content" },
  { id: "website", idText: "Website", enText: "Website" },
];

/** Sidebar menu while the user works inside one site. Uses the Webjoz tokens,
 *  not the site's theme, so it stays readable whatever the site looks like. */
export function SiteSidebarNav({ siteId, current, onNavigate }: { siteId: number; current: string; onNavigate?: () => void }) {
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const commerce = useSiteCommerce(siteId);
  const [loaded, setSite] = useState<SiteSummary | null>(null);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    request<SiteSummary>(`/sites/${siteId}`, { headers: { "X-Tenant-ID": String(activeTenantId) } }, token)
      .then((res) => {
        if (!cancelled && res.data) setSite(res.data);
      })
      .catch(() => {
        // The menu still works without the site's name.
      });
    return () => {
      cancelled = true;
    };
  }, [token, activeTenantId, siteId]);

  // Never show the previous site's name while the next one loads.
  const site = loaded?.id === siteId ? loaded : null;
  const items = siteNavItems(commerce, current);

  return (
    <nav className="space-y-4" aria-label={tr("Menu website", "Site menu")}>
      <Link href="/dashboard/sites" onClick={onNavigate} className="flex items-center gap-1 px-1 text-xs font-semibold text-muted-foreground hover:text-primary">
        <ChevronLeft className="size-4" /> {tr("Semua website", "All websites")}
      </Link>

      <div className="rounded-2xl border border-border/60 bg-muted/30 p-3">
        <p className="truncate text-sm font-bold text-foreground">{site?.name ?? "…"}</p>
        {site?.subdomain && <p className="truncate text-[11px] text-muted-foreground">{tenantHost(site.subdomain)}</p>}
        {site && (
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className={cn("size-2 rounded-full", site.status === "published" ? "bg-emerald-500" : "bg-amber-500")} aria-hidden="true" />
              {site.status === "published" ? tr("Terbit", "Published") : tr("Draf", "Draft")}
            </span>
            {site.status === "published" && site.subdomain && (
              <a href={tenantSiteUrl(site.subdomain)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-semibold text-primary">
                {tr("Lihat", "View")} <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        )}
        {site && <SitePortfolioToggle key={site.id} siteId={site.id} initial={commerce?.portfolio ?? !!site.has_portfolio} />}
        {site && <SiteSalesSelect key={`sales-${site.id}`} siteId={site.id} initial={commerce?.salesMode || site.sales_mode || ""} />}
      </div>

      {GROUPS.map((group) => {
        const list = items.filter((item) => item.group === group.id);
        if (list.length === 0) return null;
        return (
          <div key={group.id} className="space-y-1">
            <h3 className="px-4 text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground/60">{tr(group.idText, group.enText)}</h3>
            {list.map(({ href, labelKey, icon: Icon }) => {
              const active = current === href;
              return (
                <Link
                  key={href}
                  href={getSiteDashboardUrl(siteId, href)}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-4 py-2 text-sm transition-colors",
                    active
                      ? "bg-primary/12 font-bold text-primary"
                      : "font-medium text-muted-foreground hover:bg-primary/5 hover:text-primary"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{t(labelKey)}</span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
