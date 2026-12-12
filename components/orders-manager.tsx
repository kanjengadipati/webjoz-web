"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import {
  Loader2, Search, RefreshCw, Copy, Check, ShoppingBag,
  Phone, Mail, MessageSquare, User, Clock, ArrowRight,
  MapPin, Truck, Save, Download,
} from "lucide-react";
import { Badge, CustomSelect } from "webjoz-ui";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";

interface OrderItem {
  id?: string;
  name?: string;
  qty?: number;
  price_display?: string | null;
  price_amount?: number | null;
}

interface Order {
  id: number;
  order_no: string;
  tenant_id: number;
  site_id: number;
  customer_name: string;
  customer_phone: string;
  email?: string;
  message?: string;
  shipping_address?: string;
  notes?: string;
  courier?: string;
  tracking_number?: string;
  payment_status?: string;
  payment_ref?: string;
  paid_at?: string | null;
  items: OrderItem[];
  subtotal?: number | null;
  status: string;
  source_url?: string;
  created_at: string;
  updated_at: string;
}

interface Site {
  id: number;
  name: string;
  subdomain?: string;
}

const STATUS_LIST = ["new", "confirmed", "processing", "shipped", "done", "cancelled"] as const;
type OrderStatus = (typeof STATUS_LIST)[number];

const STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  new:         { label: "Baru",          cls: "bg-sky-100 text-sky-700 border-sky-200" },
  confirmed:   { label: "Dikonfirmasi",  cls: "bg-blue-100 text-blue-700 border-blue-200" },
  processing:  { label: "Diproses",      cls: "bg-amber-100 text-amber-700 border-amber-200" },
  shipped:     { label: "Dikirim",       cls: "bg-violet-100 text-violet-700 border-violet-200" },
  done:        { label: "Selesai",       cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  cancelled:   { label: "Dibatalkan",    cls: "bg-rose-100 text-rose-700 border-rose-200" },
};

const fmtIDR = (n?: number | null) => {
  if (n == null) return "";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
};

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  return fallback;
}

function ShippingEditor({
  order,
  locale,
  saving,
  onSave,
}: {
  order: Order;
  locale: string;
  saving: boolean;
  onSave: (courier: string, trackingNumber: string) => void;
}) {
  const [courier, setCourier] = useState(order.courier ?? "");
  const [tracking, setTracking] = useState(order.tracking_number ?? "");

  return (
    <div className="rounded-xl border border-border/70 p-3 text-sm">
      <div className="text-xs opacity-50 mb-2"><Truck className="inline w-3.5 h-3.5 mr-1" />{locale === "en" ? "Courier & Tracking" : "Kurir & Resi"}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          value={courier}
          onChange={(e) => setCourier(e.target.value)}
          placeholder={locale === "en" ? "Courier (JNE, J&T, …)" : "Kurir (JNE, J&T, …)"}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
        />
        <input
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          placeholder={locale === "en" ? "Tracking number" : "Nomor resi"}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
        />
      </div>
      <button
        type="button"
        onClick={() => onSave(courier, tracking)}
        disabled={saving}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50 cursor-pointer"
      >
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
        {locale === "en" ? "Save" : "Simpan"}
      </button>
    </div>
  );
}

const PAYMENT_META: Record<string, { id: string; en: string }> = {
  unpaid: { id: "Belum dibayar", en: "Unpaid" },
  proof_submitted: { id: "Menunggu verifikasi", en: "Awaiting verification" },
  paid: { id: "Lunas", en: "Paid" },
  refunded: { id: "Dikembalikan", en: "Refunded" },
};

interface PaymentAttempt {
  id: number;
  gateway_order_id: string;
  amount: number;
  status: string;
  expires_at: string;
  created_at: string;
}

const ATTEMPT_META: Record<string, { id: string; en: string; cls: string }> = {
  pending: { id: "Menunggu bayar", en: "Awaiting payment", cls: "border-amber-300 bg-amber-50 text-amber-700" },
  paid: { id: "Lunas", en: "Paid", cls: "border-emerald-300 bg-emerald-50 text-emerald-700" },
  failed: { id: "Gagal", en: "Failed", cls: "border-rose-300 bg-rose-50 text-rose-700" },
  expired: { id: "Kedaluwarsa", en: "Expired", cls: "border-border" },
  refunded: { id: "Direfund", en: "Refunded", cls: "border-border" },
};

/** Online-payment (Midtrans) history for one order. Renders nothing when the order never used the gateway. */
function PaymentAttempts({ orderId, paymentStatus, token, tenantId, locale }: { orderId: number; paymentStatus?: string; token: string | null; tenantId: number | null; locale: string }) {
  const [attempts, setAttempts] = useState<PaymentAttempt[]>([]);
  useEffect(() => {
    if (!token || !tenantId) return;
    let cancelled = false;
    request<PaymentAttempt[]>(`/orders/${orderId}/payment-attempts`, { headers: { "X-Tenant-ID": tenantId.toString() } }, token)
      .then((res) => {
        if (!cancelled) setAttempts(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (!cancelled) setAttempts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, paymentStatus, token, tenantId]);

  if (attempts.length === 0) return null;
  const fmt = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
  const when = (v: string) => new Date(v).toLocaleString(locale === "en" ? "en-US" : "id-ID");
  return (
    <div className="rounded-xl border border-border/70 p-3 text-sm">
      <div className="text-xs opacity-50 mb-2">{locale === "en" ? "Online payment (Midtrans)" : "Pembayaran online (Midtrans)"}</div>
      <ul className="space-y-2">
        {attempts.map((a) => {
          const m = ATTEMPT_META[a.status];
          return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="break-all font-mono">{a.gateway_order_id}</div>
                <div className="opacity-60">
                  {fmt(a.amount)} · {when(a.created_at)}
                  {a.status === "pending" && ` · ${locale === "en" ? "expires" : "berlaku sampai"} ${when(a.expires_at)}`}
                </div>
              </div>
              <span className={`rounded-full border px-2 py-0.5 font-bold ${m?.cls ?? "border-border"}`}>{m ? (locale === "en" ? m.en : m.id) : a.status}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PaymentEditor({
  order,
  locale,
  saving,
  onSave,
}: {
  order: Order;
  locale: string;
  saving: boolean;
  onSave: (status: string, ref: string) => void;
}) {
  const current = order.payment_status || "unpaid";
  const [ref, setRef] = useState(order.payment_ref ?? "");
  const label = (s: string) => (PAYMENT_META[s] ? (locale === "en" ? PAYMENT_META[s].en : PAYMENT_META[s].id) : s);
  const paidAt = order.paid_at ? new Date(order.paid_at).toLocaleString(locale === "en" ? "en-US" : "id-ID") : null;

  return (
    <div className="rounded-xl border border-border/70 p-3 text-sm">
      <div className="text-xs opacity-50 mb-2">{locale === "en" ? "Payment" : "Pembayaran"}</div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${current === "paid" ? "border-emerald-300 bg-emerald-50 text-emerald-700" : current === "proof_submitted" ? "border-amber-300 bg-amber-50 text-amber-700" : "border-border"}`}>
          {label(current)}
        </span>
        {paidAt && <span className="text-xs opacity-60">{paidAt}</span>}
      </div>
      <input
        value={ref}
        onChange={(e) => setRef(e.target.value)}
        maxLength={200}
        placeholder={locale === "en" ? "Transfer reference / payer name" : "Referensi transfer / nama pengirim"}
        className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {current !== "paid" && (
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave("paid", ref)}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
          >
            {locale === "en" ? "Mark as paid" : "Tandai lunas"}
          </button>
        )}
        {current !== "unpaid" && (
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave("unpaid", ref)}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {locale === "en" ? "Reset to unpaid" : "Kembalikan ke belum dibayar"}
          </button>
        )}
        {current === "paid" && (
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave("refunded", ref)}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {locale === "en" ? "Mark refunded" : "Tandai dikembalikan"}
          </button>
        )}
      </div>
    </div>
  );
}

type Period = "all" | "7d" | "30d" | "month";

/** Start of the selected period, or null for "all". */
function periodStart(period: Period): Date | null {
  const now = new Date();
  if (period === "7d") return new Date(now.getTime() - 7 * 24 * 3600 * 1000);
  if (period === "30d") return new Date(now.getTime() - 30 * 24 * 3600 * 1000);
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  return null;
}

const NUMERIC_LIKE = /^[+-]?[\d\s().-]+$/;

/**
 * One CSV cell. Quotes are doubled, and text that a spreadsheet would run as a
 * formula (starts with = + - @, tab or CR) is prefixed with an apostrophe;
 * phone-number-like values such as +62812... are left alone.
 */
export function csvCell(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (/^[=@\t\r]/.test(text) || (/^[+-]/.test(text) && !NUMERIC_LIKE.test(text))) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export interface OrdersManagerProps {
  /** When set, only this website's orders are shown (per-site dashboard). */
  siteId?: number;
  /** Display name for the scoped website, avoids showing "#id" before sites load. */
  siteName?: string;
  /** Hide the website filter when the page is already scoped to one site. */
  hideSiteFilter?: boolean;
  /** Set false when the parent page already provides its own spacing. */
  padded?: boolean;
}

export function OrdersManager({
  siteId,
  siteName,
  hideSiteFilter,
  padded = true,
}: OrdersManagerProps) {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { locale, t } = useI18n();
  const { activeTenantId } = useActiveTenant();

  const isScoped = siteId != null;
  const [orders, setOrders] = useState<Order[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSiteId, setSelectedSiteId] = useState(isScoped ? String(siteId) : "all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [period, setPeriod] = useState<Period>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shippingSaving, setShippingSaving] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);

  const fetchData = async () => {
    if (!token || !activeTenantId) return;
    try {
      setLoading(true);
      const ordersRes = await request<Order[]>("/orders", {
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);
      setOrders(ordersRes.data || []);

      const sitesRes = await request<Site[]>("/sites", {
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);
      setSites(sitesRes.data || []);
    } catch (err) {
      pushToast(errorMessage(err, t("dashboard.toast.ordersLoadFailed")), "error");
    } finally {
      setLoading(false);
    }
  };

   
  useEffect(() => {
    if (activeTenantId) fetchData();
  }, [activeTenantId]);

  // Keep the scope in sync when the parent route changes website.
   
  useEffect(() => {
    if (siteId != null) {
      setSelectedSiteId(String(siteId));
      setActiveOrder(null);
      setMobileDetailOpen(false);
    }
  }, [siteId]);

  const resolveSiteName = (id: number) => {
    if (isScoped && id === siteId && siteName) return siteName;
    return sites.find((s) => s.id === id)?.name || `#${id}`;
  };

  const scopedSiteName = isScoped
    ? (siteName ?? sites.find((s) => s.id === siteId)?.name)
    : undefined;

  // Orders belonging to the selected website (all sites when "all").
  const scopedOrders = useMemo(() => {
    const from = periodStart(period);
    return orders
      .filter((o) => (selectedSiteId === "all" ? true : o.site_id === Number(selectedSiteId)))
      .filter((o) => (from ? new Date(o.created_at).getTime() >= from.getTime() : true));
  }, [orders, selectedSiteId, period]);

  const filtered = useMemo(() => {
    return scopedOrders
      .filter((o) => (statusFilter === "all" ? true : o.status === statusFilter))
      .filter((o) => (paymentFilter === "all" ? true : (o.payment_status || "unpaid") === paymentFilter))
      .filter((o) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          o.order_no?.toLowerCase().includes(q) ||
          o.customer_name?.toLowerCase().includes(q) ||
          o.customer_phone?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [scopedOrders, statusFilter, paymentFilter, searchQuery]);

  const stats = useMemo(() => {
    const count = (s: string) => scopedOrders.filter((o) => o.status === s).length;
    // Cancelled orders never count towards money. Revenue is only what is
    // marked paid; "unpaid" also covers a transfer claim nobody verified yet.
    const live = scopedOrders.filter((o) => o.status !== "cancelled");
    const sum = (list: Order[]) => list.reduce((acc, o) => acc + (o.subtotal || 0), 0);
    return {
      all: scopedOrders.length,
      new: count("new"),
      processing: count("processing"),
      done: count("done"),
      revenue: sum(live.filter((o) => o.payment_status === "paid")),
      outstanding: sum(live.filter((o) => (o.payment_status || "unpaid") === "unpaid" || o.payment_status === "proof_submitted")),
    };
  }, [scopedOrders]);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      });
    } catch { return iso; }
  };

  const exportCsv = () => {
    const en = locale === "en";
    const header = en
      ? ["Order No.", "Date", "Website", "Name", "Phone", "Email", "Shipping address", "Items", "Subtotal", "Status", "Payment status", "Payment ref", "Paid at", "Courier", "Tracking no.", "Notes"]
      : ["No. Pesanan", "Tanggal", "Website", "Nama", "Telepon", "Email", "Alamat kirim", "Item", "Subtotal", "Status", "Status bayar", "Ref. bayar", "Tgl bayar", "Kurir", "No. resi", "Catatan"];
    const payLabel = (v: string) => (PAYMENT_META[v] ? (en ? PAYMENT_META[v].en : PAYMENT_META[v].id) : v);
    const rows = filtered.map((o) =>
      [
        o.order_no,
        new Date(o.created_at).toLocaleString(en ? "en-US" : "id-ID"),
        resolveSiteName(o.site_id),
        o.customer_name,
        o.customer_phone,
        o.email,
        o.shipping_address,
        (o.items ?? []).map((it) => `${it.name ?? ""} x${it.qty ?? 1}`).join("; "),
        o.subtotal ?? "",
        STATUS_META[o.status as OrderStatus]?.label ?? o.status,
        payLabel(o.payment_status || "unpaid"),
        o.payment_ref,
        o.paid_at ? new Date(o.paid_at).toLocaleString(en ? "en-US" : "id-ID") : "",
        o.courier,
        o.tracking_number,
        o.notes || o.message,
      ]
        .map(csvCell)
        .join(","),
    );
    // BOM so Excel opens UTF-8 correctly; CRLF per RFC 4180.
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${en ? "orders" : "pesanan"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const openOrder = (o: Order) => {
    setActiveOrder(o);
    setMobileDetailOpen(true);
  };

  const updateStatus = async (o: Order, status: OrderStatus) => {
    if (!token || !activeTenantId) return;
    try {
      const res = await request<Order>(`/orders/${o.id}/status`, {
        method: "PATCH",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ status }),
      }, token);
      const updated = res.data;
      setOrders((prev) => prev.map((x) => (x.id === o.id ? updated : x)));
      if (activeOrder?.id === o.id) setActiveOrder(updated);
      pushToast(t("dashboard.toast.statusUpdated") + ": " + STATUS_META[status].label, "success");
    } catch (err) {
      pushToast(errorMessage(err, t("dashboard.toast.statusUpdateFailed")), "error");
    }
  };

  const savePayment = async (o: Order, paymentStatus: string, ref: string) => {
    if (!token || !activeTenantId) return;
    try {
      setPaymentSaving(true);
      const res = await request<Order>(`/orders/${o.id}/payment`, {
        method: "PATCH",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ payment_status: paymentStatus, payment_ref: ref.trim() }),
      }, token);
      const updated = res.data;
      setOrders((prev) => prev.map((x) => (x.id === o.id ? updated : x)));
      if (activeOrder?.id === o.id) setActiveOrder(updated);
      pushToast(locale === "en" ? "Payment updated" : "Pembayaran diperbarui", "success");
    } catch (err) {
      pushToast(errorMessage(err, locale === "en" ? "Failed to update payment" : "Gagal memperbarui pembayaran"), "error");
    } finally {
      setPaymentSaving(false);
    }
  };

  const saveShipping = async (o: Order, courier: string, trackingNumber: string) => {
    if (!token || !activeTenantId) return;
    try {
      setShippingSaving(true);
      const res = await request<Order>(`/orders/${o.id}/shipping`, {
        method: "PATCH",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({
          courier: courier.trim(),
          tracking_number: trackingNumber.trim(),
        }),
      }, token);
      const updated = res.data;
      setOrders((prev) => prev.map((x) => (x.id === o.id ? updated : x)));
      if (activeOrder?.id === o.id) setActiveOrder(updated);
      pushToast(locale === "en" ? "Shipping details saved" : "Detail pengiriman disimpan", "success");
    } catch (err) {
      pushToast(errorMessage(err, locale === "en" ? "Failed to save shipping details" : "Gagal menyimpan detail pengiriman"), "error");
    } finally {
      setShippingSaving(false);
    }
  };

  const OrderStatusPill = ({ status }: { status: string }) => {
    const meta = STATUS_META[status as OrderStatus] ?? { label: status, cls: "bg-gray-100 text-gray-700 border-gray-200" };
    return <Badge className={`border ${meta.cls}`}>{meta.label}</Badge>;
  };

  const summaryContent = (o: Order) => {
    const itemCount = o.items?.length ?? 0;
    const totalQty = o.items?.reduce((a, i) => a + (i.qty || 0), 0) ?? 0;
    return (
      <div className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-sm">
        {o.items && o.items.length > 0 ? (
          o.items.map((item, i) => (
            <div key={i} className="flex justify-between gap-3">
              <span className="truncate">{item.name || "Item"}{item.qty && item.qty > 1 ? ` × ${item.qty}` : ""}</span>
              <span className="font-semibold shrink-0">{item.price_display || (item.price_amount != null ? fmtIDR(item.price_amount) : "")}</span>
            </div>
          ))
        ) : (
          <span className="opacity-70">Tidak ada detail item.</span>
        )}
        {(o.subtotal != null) && (
          <div className="flex justify-between gap-3 border-t border-border/60 pt-2 font-bold">
            <span>{itemCount} item / {totalQty} pcs</span>
            <span>{fmtIDR(o.subtotal)}</span>
          </div>
        )}
      </div>
    );
  };

  const detailDrawer = (o: Order | null) => {
    if (!o) return null;
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-start justify-between gap-3">
          <div>
            <button type="button" onClick={() => copyToClipboard(o.order_no, `d-${o.id}`)} className="inline-flex items-center gap-1.5 text-lg font-bold hover:opacity-70 cursor-pointer">
              {o.order_no}
              {copiedKey === `d-${o.id}` ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 opacity-50" />}
            </button>
            <p className="text-sm opacity-60 mt-0.5">
              {!isScoped && <>{resolveSiteName(o.site_id)} · </>}{formatDate(o.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <OrderStatusPill status={o.status} />
            <CustomSelect
              value={o.status}
              onChange={(val) => updateStatus(o, val as OrderStatus)}
              options={STATUS_LIST.map((s) => ({
                value: s,
                label: STATUS_META[s].label,
              }))}
              size="sm"
              className="w-36"
            />
          </div>
        </div>

        <div className="space-y-3 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl border border-border/70 p-3">
              <div className="text-xs opacity-50 mb-1"><User className="inline w-3.5 h-3.5 mr-1" />Nama</div>
              <div className="font-semibold">{o.customer_name}</div>
            </div>
            <div className="rounded-xl border border-border/70 p-3">
              <div className="text-xs opacity-50 mb-1"><Phone className="inline w-3.5 h-3.5 mr-1" />Telepon</div>
              <div className="font-semibold">{o.customer_phone}</div>
            </div>
          </div>
          {o.email && (
            <div className="rounded-xl border border-border/70 p-3 text-sm">
              <div className="text-xs opacity-50 mb-1"><Mail className="inline w-3.5 h-3.5 mr-1" />Email</div>
              <div className="font-semibold">{o.email}</div>
            </div>
          )}
          <div className="rounded-xl border border-border/70 p-3 text-sm">
            <div className="text-xs opacity-50 mb-1"><ShoppingBag className="inline w-3.5 h-3.5 mr-1" />Ringkasan</div>
            {summaryContent(o)}
          </div>
          {o.shipping_address && (
            <div className="rounded-xl border border-border/70 p-3 text-sm">
              <div className="text-xs opacity-50 mb-1"><MapPin className="inline w-3.5 h-3.5 mr-1" />{locale === "en" ? "Shipping Address" : "Alamat Pengiriman"}</div>
              <p className="whitespace-pre-wrap">{o.shipping_address}</p>
            </div>
          )}
          {o.notes && (
            <div className="rounded-xl border border-border/70 p-3 text-sm">
              <div className="text-xs opacity-50 mb-1"><MessageSquare className="inline w-3.5 h-3.5 mr-1" />{locale === "en" ? "Buyer Notes" : "Catatan Pembeli"}</div>
              <p className="whitespace-pre-wrap">{o.notes}</p>
            </div>
          )}
          {o.message && (
            <div className="rounded-xl border border-border/70 p-3 text-sm">
              <div className="text-xs opacity-50 mb-1"><MessageSquare className="inline w-3.5 h-3.5 mr-1" />{locale === "en" ? "Order Message" : "Pesan Pesanan"}</div>
              <p className="whitespace-pre-wrap">{o.message}</p>
            </div>
          )}
          <PaymentEditor
            key={`pay-${o.id}-${o.payment_status ?? ""}`}
            order={o}
            locale={locale}
            saving={paymentSaving}
            onSave={(status, ref) => savePayment(o, status, ref)}
          />
          <PaymentAttempts
            orderId={o.id}
            paymentStatus={o.payment_status}
            token={token}
            tenantId={activeTenantId}
            locale={locale}
          />
          <ShippingEditor
            key={o.id}
            order={o}
            locale={locale}
            saving={shippingSaving}
            onSave={(courier, tracking) => saveShipping(o, courier, tracking)}
          />
        </div>

        <div className="mt-auto pt-4">
          <span className="text-xs opacity-50">Status saat ini: </span>
          <OrderStatusPill status={o.status} />
        </div>
      </div>
    );
  };

  return (
    <div className={padded ? "p-6" : ""}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{locale === "en" ? "Orders" : "Pesanan"}</h1>
          <p className="text-sm opacity-60 mt-0.5">
            {isScoped
              ? (locale === "en" ? `Incoming orders from ${scopedSiteName || "this website"}.` : `Pesanan masuk dari ${scopedSiteName || "website ini"}.`)
              : (locale === "en" ? "Manage incoming orders from your websites." : "Kelola pesanan masuk dari website Anda.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || filtered.length === 0}
            title={locale === "en" ? "Download the orders currently shown as CSV" : "Unduh pesanan yang sedang tampil sebagai CSV"}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted/50 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> {locale === "en" ? "Export CSV" : "Ekspor CSV"}
          </button>
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted/50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> {locale === "en" ? "Refresh" : "Segarkan"}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        {[
          { label: locale === "en" ? "All" : "Semua", value: stats.all },
          { label: locale === "en" ? "New" : "Baru", value: stats.new },
          { label: locale === "en" ? "Processing" : "Diproses", value: stats.processing },
          { label: locale === "en" ? "Done" : "Selesai", value: stats.done },
          { label: locale === "en" ? "Revenue (paid)" : "Omzet (lunas)", value: fmtIDR(stats.revenue) },
          { label: locale === "en" ? "Unpaid" : "Belum dibayar", value: fmtIDR(stats.outstanding) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-3">
            <div className="text-xs opacity-60">{s.label}</div>
            <div className="text-lg font-bold truncate">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={locale === "en" ? "Search order no., name, or phone…" : "Cari no. pesanan, nama, atau telepon…"}
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm"
          />
        </div>
        {!isScoped && !hideSiteFilter && (
          <div className="w-48">
            <CustomSelect
              value={selectedSiteId}
              onChange={(val) => {
                setSelectedSiteId(val);
                // Close any open order that belongs to the previously selected site.
                setActiveOrder(null);
                setMobileDetailOpen(false);
              }}
              options={[
                { value: "all", label: locale === "en" ? "All Websites" : "Semua Website" },
                ...sites.map((s) => ({ value: s.id.toString(), label: s.name })),
              ]}
              size="sm"
            />
          </div>
        )}
        <div className="w-40">
          <CustomSelect
            value={period}
            onChange={(v) => setPeriod(v as Period)}
            options={[
              { value: "all", label: locale === "en" ? "All time" : "Semua waktu" },
              { value: "7d", label: locale === "en" ? "Last 7 days" : "7 hari terakhir" },
              { value: "30d", label: locale === "en" ? "Last 30 days" : "30 hari terakhir" },
              { value: "month", label: locale === "en" ? "This month" : "Bulan ini" },
            ]}
            size="sm"
          />
        </div>
        <div className="w-44">
          <CustomSelect
            value={paymentFilter}
            onChange={setPaymentFilter}
            options={[
              { value: "all", label: locale === "en" ? "All payments" : "Semua pembayaran" },
              ...["unpaid", "proof_submitted", "paid", "refunded"].map((v) => ({
                value: v,
                label: PAYMENT_META[v] ? (locale === "en" ? PAYMENT_META[v].en : PAYMENT_META[v].id) : v,
              })),
            ]}
            size="sm"
          />
        </div>
        <div className="w-44">
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: locale === "en" ? "All Statuses" : "Semua Status" },
              ...STATUS_LIST.map((s) => ({ value: s, label: STATUS_META[s].label })),
            ]}
            size="sm"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-24"><Loader2 className="w-6 h-6 animate-spin opacity-50" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-20 text-center text-sm opacity-60">
          {locale === "en" ? "No orders found." : "Tidak ada pesanan ditemukan."}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((o) => (
            <div key={o.id} className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary/50 transition-colors">
              <button type="button" onClick={() => openOrder(o)} className="flex items-center gap-3 text-left flex-1 min-w-[200px] cursor-pointer">
                <span className="font-bold">{o.order_no}</span>
              </button>
              {!mobileDetailOpen && (
                <>
                  <div className="flex items-center gap-2 w-28 shrink-0 text-sm text-muted-foreground">
                    <User className="w-4 h-4 shrink-0" /> <span className="truncate">{o.customer_name}</span>
                  </div>
                  <div className="flex items-center gap-2 w-32 shrink-0 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4 shrink-0" /> <span className="truncate">{formatDate(o.created_at)}</span>
                  </div>
                  {!isScoped && (
                    <div className="w-28 shrink-0 text-xs text-muted-foreground truncate">{resolveSiteName(o.site_id)}</div>
                  )}
                  <div className="shrink-0 text-sm font-semibold">{fmtIDR(o.subtotal)}</div>
                  <OrderStatusPill status={o.status} />
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Mobile detail bottom sheet */}
      {mobileDetailOpen && activeOrder && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileDetailOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-2xl bg-background p-5 shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted-foreground/20" />
            <button type="button" onClick={() => setMobileDetailOpen(false)} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer">
              <ArrowRight className="w-4 h-4 rotate-180" /> {locale === "en" ? "Close" : "Tutup"}
            </button>
            {detailDrawer(activeOrder)}
          </div>
        </div>
      )}

      {/* Desktop side detail */}
      {activeOrder && !mobileDetailOpen && (
        <div className="fixed right-0 top-[64px] bottom-0 z-30 w-full max-w-md border-l border-border bg-background p-5 shadow-2xl overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-muted-foreground">{resolveSiteName(activeOrder.site_id)}</span>
            <button type="button" onClick={() => setActiveOrder(null)} className="rounded-lg p-1 hover:bg-muted cursor-pointer" aria-label={locale === "en" ? "Close" : "Tutup"}>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
          {detailDrawer(activeOrder)}
        </div>
      )}
    </div>
  );
}
