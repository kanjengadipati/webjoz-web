"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { decodeSiteId } from "@/lib/sqids";
import { useSiteCommerce } from "@/lib/use-site-commerce";
import { SitePageShell } from "@/components/site-page-shell";
import { SitePortfolioToggle } from "@/components/site-portfolio-toggle";
import { SiteSalesSelect } from "@/components/site-sales-select";
import { getSiteDashboardUrl } from "@/lib/sqids";

interface SiteInfo {
  id: number;
  name: string;
  has_portfolio?: boolean;
  sales_mode?: string;
}

export default function SiteSettingsPage() {
  const params = useParams();
  const siteId = decodeSiteId(params?.id as string);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { locale } = useI18n();
  const en = locale === "en";
  const tr = (idText: string, enText: string) => (en ? enText : idText);

  const features = useSiteCommerce(siteId);
  const [site, setSite] = useState<SiteInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token || !activeTenantId || !siteId) return;
    let cancelled = false;
    request<SiteInfo>(`/sites/${siteId}`, { headers: { "X-Tenant-ID": String(activeTenantId) } }, token)
      .then((res) => {
        if (!cancelled) setSite(res.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setSite(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, activeTenantId, siteId]);

  if (loading) {
    return (
      <SitePageShell siteId={siteId} width="medium">
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </SitePageShell>
    );
  }

  return (
    <SitePageShell siteId={siteId} width="medium">
      <div>
        <h1 className="text-xl font-bold">{tr("Pengaturan Website", "Website Settings")}</h1>
        <p className="text-sm text-muted-foreground">
          {tr(
            "Kelola fitur yang aktif pada website ini seperti menu portofolio dan mode pesanan online.",
            "Manage active features for this website such as the portfolio menu and online orders mode.",
          )}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Fitur Website", "Website Features")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {site && (
            <>
              <div className="pb-4 border-b border-border/50">
                <SitePortfolioToggle
                  key={site.id}
                  siteId={site.id}
                  initial={features?.portfolio ?? !!site.has_portfolio}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {tr(
                    "Tampilkan menu Portofolio di navigasi untuk mengelola CV, proyek, pengalaman, dan keahlian.",
                    "Show the Portfolio menu in navigation to manage CV, projects, experience, and skills.",
                  )}
                </p>
              </div>
              <div>
                <SiteSalesSelect
                  key={`sales-${site.id}-${features?.salesMode ?? ""}`}
                  siteId={site.id}
                  initial={features?.salesMode || site.sales_mode || ""}
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {tr(
                    "Menentukan tombol di tiap produk: daftar saja, chat WhatsApp, formulir ke Leads, atau keranjang.",
                    "Decides the button on each product: list only, WhatsApp chat, form to Leads, or cart.",
                  )}
                </p>
                {(features?.salesMode || site.sales_mode) === "store" && (
                  <Link href={getSiteDashboardUrl(siteId, "/store") + "#payments"} className="mt-1.5 inline-block text-sm text-primary underline underline-offset-4">
                    {tr("Atur pembayaran di Toko →", "Set up payments in Store →")}
                  </Link>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </SitePageShell>
  );
}
