"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Circle, X } from "lucide-react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { encodeSiteId } from "@/lib/sqids";
import { useI18n } from "@/lib/i18n/context";

type Step = { key: string; label: string; hint: string; done: boolean; href?: string; optional?: boolean };

/** Item katalog yang siap dijual: ada nama dan harga > 0. */
export function countSellableItems(content: any): number {
  const cats = content?.catalog?.categories;
  if (!Array.isArray(cats)) return 0;
  let n = 0;
  for (const c of cats) {
    for (const it of Array.isArray(c?.items) ? c.items : []) {
      const price = Number(it?.price_amount);
      if (it?.name && Number.isFinite(price) && price > 0) n++;
    }
  }
  return n;
}

/**
 * Pengaturan pembayaran dianggap siap bila pemilik sudah mengeditnya (penanda
 * _is_example hilang) dan minimal satu metode punya detail (no. rekening/QRIS).
 */
export function paymentsReady(content: any): boolean {
  const p = content?.payments;
  if (!p || p._is_example === true) return false;
  const methods = Array.isArray(p.methods) ? p.methods : [];
  return methods.some((m: any) => m?.enabled !== false && (String(m?.detail ?? "").trim() !== "" || !!m?.image));
}

/**
 * Daftar langkah "toko siap menerima pesanan". Hanya untuk situs yang punya
 * katalog; hilang otomatis saat semua langkah wajib selesai, atau bila ditutup.
 */
export function StoreChecklist({ siteId }: { siteId: number }) {
  const { t } = useI18n();
  const token = useAuthToken();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const plan = activeTenant?.tenant?.plan;
  const paid = !!plan && plan !== "free";
  const dismissKey = `webjoz.storeChecklist.dismissed.${siteId}`;

  const [content, setContent] = useState<any>(null);
  const [gatewayOn, setGatewayOn] = useState(false);
  const [shippingOn, setShippingOn] = useState(false);
  const [orders, setOrders] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(dismissKey) === "1");
    } catch {
      /* storage tidak tersedia */
    }
  }, [dismissKey]);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    const headers = { "X-Tenant-ID": activeTenantId.toString() };
    (async () => {
      const [c, g, o, sh] = await Promise.allSettled([
        request<any>(`/sites/${siteId}/content`, { headers }, token),
        request<{ configured: boolean; enabled: boolean }>(`/sites/${siteId}/payment-gateway`, { headers }, token),
        request<unknown[]>(`/orders?site_id=${siteId}&limit=1`, { headers }, token),
        request<{ enabled: boolean; origin_id: number; couriers?: string[] }>(`/sites/${siteId}/shipping-settings`, { headers }, token),
      ]);
      if (cancelled) return;
      if (c.status === "fulfilled") setContent(c.value.data?.content ?? {});
      if (g.status === "fulfilled") setGatewayOn(!!(g.value.data?.configured && g.value.data?.enabled));
      if (sh.status === "fulfilled") setShippingOn(!!(sh.value.data?.enabled && sh.value.data?.origin_id));
      if (o.status === "fulfilled") setOrders(Number(o.value.meta?.total ?? (o.value.data ?? []).length));
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, activeTenantId, siteId]);

  const steps: Step[] = useMemo(() => {
    const base = `/dashboard/sites/${encodeSiteId(siteId)}`;
    return [
      {
        key: "products",
        label: t("dashboard.storeChecklist.products"),
        hint: t("dashboard.storeChecklist.productsHint"),
        done: countSellableItems(content) > 0,
        href: `${base}/katalog`,
      },
      {
        key: "payments",
        label: t("dashboard.storeChecklist.payments"),
        hint: t("dashboard.storeChecklist.paymentsHint"),
        done: paymentsReady(content),
        href: `${base}/store#payments`,
      },
      {
        key: "gateway",
        label: t("dashboard.storeChecklist.gateway"),
        hint: paid ? t("dashboard.storeChecklist.gatewayHintPaid") : t("dashboard.storeChecklist.gatewayHintFree"),
        done: gatewayOn,
        href: `${base}/store#payment-gateway`,
        optional: true,
      },
      {
        key: "shipping",
        label: t("dashboard.storeChecklist.shipping"),
        hint: paid ? t("dashboard.storeChecklist.shippingHintPaid") : t("dashboard.storeChecklist.shippingHintFree"),
        done: shippingOn,
        href: `${base}/store#shipping`,
        optional: true,
      },
      {
        key: "order",
        label: t("dashboard.storeChecklist.testOrder"),
        hint: t("dashboard.storeChecklist.testOrderHint"),
        done: orders > 0,
        href: `${base}/orders`,
      },
    ];
  }, [content, gatewayOn, shippingOn, orders, paid, siteId, t]);

  if (!loaded || dismissed) return null;
  // Situs tanpa katalog bukan toko: tidak perlu daftar ini.
  if (!content?.catalog) return null;
  const required = steps.filter((s) => !s.optional);
  if (required.every((s) => s.done)) return null;

  const doneCount = required.filter((s) => s.done).length;

  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-label={t("dashboard.storeChecklist.aria")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{t("dashboard.storeChecklist.title", undefined, { done: String(doneCount), total: String(required.length) })}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{t("dashboard.storeChecklist.subtitle")}</p>
        </div>
        <button
          type="button"
          aria-label={t("dashboard.storeChecklist.close")}
          className="text-muted-foreground hover:text-foreground"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem(dismissKey, "1");
            } catch {
              /* abaikan */
            }
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <ul className="mt-3 space-y-1">
        {steps.map((s) => {
          const inner = (
            <>
              {s.done ? (
                <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0 group-hover:text-foreground transition-colors" />
              )}
              <div className="min-w-0 flex-1">
                <span className={`text-sm font-medium ${s.done ? "text-muted-foreground line-through" : "group-hover:text-foreground"}`}>
                  {s.label}
                </span>
                {!s.done && <p className="text-xs text-muted-foreground">{s.hint}</p>}
              </div>
              {s.href && !s.done && (
                <ChevronRight className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              )}
            </>
          );

          return (
            <li key={s.key}>
              {s.href && !s.done ? (
                <Link
                  href={s.href}
                  className="group flex items-start gap-2.5 rounded-lg px-2.5 py-2 -mx-2.5 hover:bg-muted/50 transition-colors"
                >
                  {inner}
                </Link>
              ) : (
                <div className="flex items-start gap-2.5 px-2.5 py-1.5 -mx-2.5">
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
