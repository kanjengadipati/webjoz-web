"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "webjoz-ui";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";
import { ShippingSettingsCard } from "@/components/shipping-settings-card";
import { StoreVouchersCard } from "@/components/store-vouchers-card";
import { SiteSubNav } from "@/components/site-sub-nav";
import { PaymentGatewayCard } from "@/components/payment-gateway-card";
import { useI18n } from "@/lib/i18n/context";
import { decodeSiteId, encodeSiteId } from "@/lib/sqids";

interface StoreSettings {
  accepting_orders: boolean;
  closed_message: string;
  min_order_amount: number;
  abandoned_hours: number;
  notify_buyer_email: boolean;
}

const DEFAULTS: StoreSettings = {
  accepting_orders: true,
  closed_message: "",
  min_order_amount: 0,
  abandoned_hours: 48,
  notify_buyer_email: true,
};

const MIN_HOURS = 12;
const MAX_HOURS = 720;
const INPUT = "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm";

interface PaymentsInfo {
  title?: string;
  methods?: { label?: string }[];
  shipping_note?: string;
  return_policy?: string;
  _is_example?: boolean;
}

export default function StoreSettingsPage() {
  const { id } = useParams();
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();
  const { locale } = useI18n();
  const en = locale === "en";
  const tr = (idText: string, enText: string) => (en ? enText : idText);

  const siteId = decodeSiteId(id as string);
  const headers = { "X-Tenant-ID": activeTenantId?.toString() ?? "" };

  const [form, setForm] = useState<StoreSettings>(DEFAULTS);
  const [payments, setPayments] = useState<PaymentsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await request<StoreSettings>(`/sites/${siteId}/store-settings`, { headers }, token);
        if (!cancelled && res.data) setForm({ ...DEFAULTS, ...res.data });
      } catch (err: any) {
        pushToast(err?.message || tr("Gagal memuat pengaturan toko.", "Failed to load store settings."), "error");
      }
      try {
        const res = await request<any>(`/sites/${siteId}/content`, { headers }, token);
        const content = (res.data as any)?.content ?? res.data;
        if (!cancelled) setPayments((content?.payments as PaymentsInfo) ?? {});
      } catch {
        // The summary card is optional.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeTenantId, siteId]);

  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setForm((f) => ({ ...f, [k]: v }));

  const hoursInvalid = form.abandoned_hours < MIN_HOURS || form.abandoned_hours > MAX_HOURS;

  const save = async () => {
    if (hoursInvalid) {
      pushToast(
        tr(`Batas bayar harus ${MIN_HOURS}–${MAX_HOURS} jam.`, `Payment window must be ${MIN_HOURS}–${MAX_HOURS} hours.`),
        "error"
      );
      return;
    }
    setSaving(true);
    try {
      const res = await request<StoreSettings>(
        `/sites/${siteId}/store-settings`,
        { method: "PUT", headers, body: JSON.stringify(form) },
        token
      );
      if (res.data) setForm({ ...DEFAULTS, ...res.data });
      pushToast(tr("Pengaturan toko disimpan.", "Store settings saved."), "success");
    } catch (err: any) {
      pushToast(err?.message || tr("Gagal menyimpan.", "Failed to save."), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80">
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
      </div>
    );
  }

  const methodCount = (payments?.methods ?? []).filter((m) => (m.label || "").trim()).length;
  const checklist = [
    {
      ok: methodCount > 0,
      label: methodCount > 0
        ? tr("Metode pembayaran terisi", "Payment methods filled in")
        : tr("Metode pembayaran belum terisi", "Payment methods not filled in"),
    },
    {
      ok: !!payments?.shipping_note?.trim(),
      label: payments?.shipping_note?.trim()
        ? tr("Info pengiriman terisi", "Shipping info filled in")
        : tr("Info pengiriman belum terisi", "Shipping info not filled in"),
    },
    {
      ok: !!payments?.return_policy?.trim(),
      label: payments?.return_policy?.trim()
        ? tr("Kebijakan retur terisi", "Return policy filled in")
        : tr("Kebijakan retur belum terisi", "Return policy not filled in"),
    },
  ];
  const isExample = payments?._is_example === true;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      <SiteSubNav siteId={siteId} />

      <div>
        <h1 className="text-xl font-bold">{tr("Pengaturan Toko", "Store settings")}</h1>
        <p className="text-sm text-muted-foreground">
          {tr(
            "Atur aturan toko Anda di satu tempat. Aturan ini diterapkan di server, bukan hanya di tampilan.",
            "Manage your store rules in one place. These rules are enforced on the server, not just in the UI."
          )}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Penerimaan pesanan", "Order intake")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.accepting_orders}
              onChange={(e) => set("accepting_orders", e.target.checked)}
            />
            <span>
              <span className="text-sm font-semibold">{tr("Toko menerima pesanan", "Store accepts orders")}</span>
              <span className="block text-xs text-muted-foreground">
                {tr(
                  "Matikan saat libur atau stok kosong. Pembeli melihat pesan di bawah dan tidak bisa checkout. Pesanan yang sudah ada tetap bisa dibayar.",
                  "Turn off during holidays or stock-outs. Buyers see the message below and cannot check out. Existing orders can still be paid."
                )}
              </span>
            </span>
          </label>

          {!form.accepting_orders && (
            <div>
              <label className="text-xs font-semibold">{tr("Pesan saat toko tutup", "Message while closed")}</label>
              <textarea
                className={INPUT}
                rows={2}
                maxLength={300}
                value={form.closed_message}
                placeholder={tr("Contoh: Toko libur sampai 5 Januari. Terima kasih!", "e.g. We are closed until 5 January. Thank you!")}
                onChange={(e) => set("closed_message", e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground mt-1">{form.closed_message.length}/300</p>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold">{tr("Minimal pesanan (Rp)", "Minimum order (IDR)")}</label>
            <input
              type="number"
              min={0}
              step={1000}
              className={INPUT}
              value={form.min_order_amount}
              onChange={(e) => set("min_order_amount", Math.max(0, Number(e.target.value) || 0))}
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              {tr("Isi 0 untuk tanpa minimum. Dihitung dari subtotal barang, belum ongkir.", "Use 0 for no minimum. Based on the item subtotal, before shipping.")}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Pesanan belum dibayar", "Unpaid orders")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-xs font-semibold">{tr("Batalkan otomatis setelah (jam)", "Auto-cancel after (hours)")}</label>
            <input
              type="number"
              min={MIN_HOURS}
              max={MAX_HOURS}
              className={INPUT}
              value={form.abandoned_hours}
              onChange={(e) => set("abandoned_hours", Number(e.target.value) || 0)}
            />
            <p className={`text-[11px] mt-1 ${hoursInvalid ? "text-red-600" : "text-muted-foreground"}`}>
              {tr(
                `Antara ${MIN_HOURS} dan ${MAX_HOURS} jam (default 48). Selama menunggu, stok barang ditahan; setelah lewat, pesanan dibatalkan dan stok dikembalikan. Hanya berlaku untuk pesanan toko online yang belum ada upaya bayar atau bukti transfer.`,
                `Between ${MIN_HOURS} and ${MAX_HOURS} hours (default 48). Stock is held while waiting; after that the order is cancelled and stock released. Applies only to storefront orders with no payment attempt or transfer proof.`
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Notifikasi pembeli", "Buyer notifications")}</CardTitle>
        </CardHeader>
        <CardContent>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.notify_buyer_email}
              onChange={(e) => set("notify_buyer_email", e.target.checked)}
            />
            <span>
              <span className="text-sm font-semibold">{tr("Kirim email status pesanan ke pembeli", "Email order updates to buyers")}</span>
              <span className="block text-xs text-muted-foreground">
                {tr(
                  "Dibayar, dikirim (dengan resi), dibatalkan, dan refund. Hanya terkirim jika pembeli mengisi email.",
                  "Paid, shipped (with tracking), cancelled and refunded. Only sent when the buyer provided an email."
                )}
              </span>
            </span>
          </label>
        </CardContent>
      </Card>

      <Button onClick={save} disabled={saving || hoursInvalid}>
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {tr("Simpan pengaturan", "Save settings")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Info pembayaran, pengiriman & retur", "Payment, shipping & return info")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <ul className="space-y-1.5">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-sm">
                {c.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                )}
                {c.label}
              </li>
            ))}
          </ul>
          {isExample && (
            <p className="text-xs text-amber-600">
              {tr("Isi saat ini masih contoh bawaan. Ganti dengan data toko Anda.", "Current content is still the sample text. Replace it with your own.")}
            </p>
          )}
          <Link
            href={`/dashboard/sites/${encodeSiteId(siteId)}/katalog`}
            className="inline-block text-sm text-primary underline"
          >
            {tr("Edit di halaman Katalog", "Edit on the Catalog page")}
          </Link>
        </CardContent>
      </Card>

      <ShippingSettingsCard siteId={siteId} />

      {token && activeTenantId && (
        <StoreVouchersCard siteId={siteId} tenantId={activeTenantId} token={token} />
      )}

      <PaymentGatewayCard siteId={siteId} />
    </div>
  );
}
