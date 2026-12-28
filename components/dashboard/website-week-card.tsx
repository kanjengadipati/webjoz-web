"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Inbox, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";

interface Analytics {
  total_pageviews: number;
  total_pageviews_previous_period: number;
  unique_visitors: number;
}

interface Lead {
  id: number;
  created_at: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  type: string;
  site_id?: number;
}

const DAY = 24 * 60 * 60 * 1000;
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Messages from the contact form: everything that is not a storefront order. */
export function isContactLead(l: Pick<Lead, "type">): boolean {
  return (l.type || "contact") !== "order";
}

/**
 * Weekly glance for any site (portfolio, company profile, store...): visits and
 * messages from the contact form. Hidden until there is something to show.
 */
export function WebsiteWeekCard({ siteId, leadsHref = "/dashboard/leads" }: { siteId?: number; leadsHref?: string } = {}) {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { locale } = useI18n();
  const en = locale === "en";
  const tr = (a: string, b: string) => (en ? b : a);

  const [stats, setStats] = useState<Analytics | null>(null);
  const [leads, setLeads] = useState<Lead[] | null>(null);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    const opts = { headers: { "X-Tenant-ID": String(activeTenantId) } };
    const to = new Date();
    const from = new Date(to.getTime() - 6 * DAY);
    Promise.all([
      request<Analytics>(`/analytics?from=${ymd(from)}&to=${ymd(to)}${siteId ? `&site_id=${siteId}` : ""}`, opts, token)
        .then((r) => r.data ?? null)
        .catch(() => null),
      request<Lead[]>("/leads", opts, token)
        .then((r) => (Array.isArray(r.data) ? r.data : []).filter((l) => !siteId || l.site_id === siteId))
        .catch(() => null),
    ]).then(([a, l]) => {
      if (cancelled) return;
      setStats(a);
      setLeads(l);
    });
    return () => {
      cancelled = true;
    };
  }, [token, activeTenantId, siteId]);

  const weekAgo = Date.now() - 7 * DAY;
  const messages = (leads ?? []).filter(isContactLead);
  const recent = messages
    .filter((l) => new Date(l.created_at).getTime() >= weekAgo)
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));

  const views = stats?.total_pageviews ?? 0;
  if (!stats && !leads) return null;
  if (views === 0 && messages.length === 0) return null;

  const prev = stats?.total_pageviews_previous_period ?? 0;
  const delta = prev > 0 ? Math.round(((views - prev) / prev) * 100) : null;

  return (
    <Card className="border-border/40 shadow-sm bg-card min-w-0 overflow-hidden rounded-2xl">
      <CardHeader className="p-4 pb-3 border-b border-border/20">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Eye className="size-4 text-primary" />
          {tr("Website 7 hari terakhir", "Website, last 7 days")}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {tr("Kunjungan halaman", "Page views")}
          </p>
          <p className="text-xl font-extrabold">{views.toLocaleString(en ? "en-US" : "id-ID")}</p>
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            {delta !== null &&
              (delta >= 0 ? (
                <TrendingUp className="size-3 text-emerald-600" />
              ) : (
                <TrendingDown className="size-3 text-red-500" />
              ))}
            {delta !== null
              ? `${delta >= 0 ? "+" : ""}${delta}% ${tr("dari minggu sebelumnya", "vs previous week")}`
              : tr("belum ada pembanding", "no comparison yet")}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {tr("Pengunjung unik", "Unique visitors")}
          </p>
          <p className="text-xl font-extrabold">{(stats?.unique_visitors ?? 0).toLocaleString(en ? "en-US" : "id-ID")}</p>
        </div>
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Inbox className="size-3.5" />
            {tr("Pesan masuk", "Messages")}
          </p>
          <p className="text-xl font-extrabold">{recent.length}</p>
          {recent.slice(0, 2).map((l) => (
            <p key={l.id} className="text-[11px] text-muted-foreground truncate">
              <span className="font-semibold text-foreground">{l.name || l.email || l.phone || "—"}</span>
              {l.message ? `: ${l.message}` : ""}
            </p>
          ))}
          <Link href={leadsHref} className="inline-block text-xs text-primary underline">
            {tr("Buka semua pesan", "Open all messages")}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
