"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ShoppingBag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";

interface OrderSummary {
  total: number;
  by_status: Record<string, number>;
  revenue: number;
  shipping_revenue?: number;
  outstanding: number;
  proof_submitted?: number;
  awaiting_fee?: number;
  open_requests?: number;
}

const idr = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
const received = (s: OrderSummary | null) => (s ? s.revenue + (s.shipping_revenue ?? 0) : 0);

/**
 * Seller's daily glance: what needs action now, and money received today and
 * this month. Renders nothing for tenants without any order, so non-sellers
 * never see an empty store card.
 */
export function StoreTodayCard() {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { locale } = useI18n();
  const en = locale === "en";
  const tr = (a: string, b: string) => (en ? b : a);

  const [all, setAll] = useState<OrderSummary | null>(null);
  const [today, setToday] = useState<OrderSummary | null>(null);
  const [month, setMonth] = useState<OrderSummary | null>(null);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    const opts = { headers: { "X-Tenant-ID": String(activeTenantId) } };
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const get = (from?: Date) =>
      request<OrderSummary>(`/orders/summary${from ? `?from=${encodeURIComponent(from.toISOString())}` : ""}`, opts, token)
        .then((r) => r.data ?? null)
        .catch(() => null);
    Promise.all([get(), get(startOfDay), get(startOfMonth)]).then(([a, d, m]) => {
      if (cancelled) return;
      setAll(a);
      setToday(d);
      setMonth(m);
    });
    return () => {
      cancelled = true;
    };
  }, [token, activeTenantId]);

  if (!all || all.total === 0) return null;

  const todo = [
    { n: all.by_status?.new ?? 0, label: tr("pesanan baru", "new orders") },
    { n: all.awaiting_fee ?? 0, label: tr("menunggu ongkir diisi", "waiting for shipping fee") },
    { n: all.proof_submitted ?? 0, label: tr("bukti bayar perlu dicek", "payment proofs to verify") },
    { n: all.open_requests ?? 0, label: tr("permintaan batal/retur dari pembeli", "cancel/return requests from buyers") },
  ].filter((x) => x.n > 0);

  return (
    <Card className="border-border/40 shadow-sm bg-card min-w-0 overflow-hidden rounded-2xl">
      <CardHeader className="p-4 pb-3 border-b border-border/20">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <ShoppingBag className="size-4 text-primary" />
          {tr("Toko hari ini", "Store today")}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {tr("Perlu tindakan", "Needs action")}
          </p>
          {todo.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tr("Semua beres.", "All caught up.")}</p>
          ) : (
            <ul className="space-y-1">
              {todo.map((x) => (
                <li key={x.label} className="flex items-center gap-1.5 text-sm">
                  <AlertCircle className="size-3.5 text-amber-500 shrink-0" />
                  <span className="font-bold">{x.n}</span> {x.label}
                </li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/orders" className="inline-block text-xs text-primary underline">
            {tr("Buka pesanan", "Open orders")}
          </Link>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {tr("Diterima hari ini", "Received today")}
          </p>
          <p className="text-xl font-extrabold">{idr(received(today))}</p>
          <p className="text-[11px] text-muted-foreground">{tr("lunas, termasuk ongkir", "paid, incl. shipping")}</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {tr("Diterima bulan ini", "Received this month")}
          </p>
          <p className="text-xl font-extrabold">{idr(received(month))}</p>
          <p className="text-[11px] text-muted-foreground">
            {tr("belum dibayar: ", "unpaid: ")}
            {idr(all.outstanding)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
