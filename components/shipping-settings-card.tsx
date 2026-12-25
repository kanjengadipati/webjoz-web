"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "webjoz-ui";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import type { ShippingDestination } from "@/lib/shipping";

interface ShippingSettings {
  enabled: boolean;
  origin_id: number;
  origin_label: string;
  couriers: string[];
  default_weight_grams: number;
  supported_couriers: string[];
  provider_ready: boolean;
  plan_allowed: boolean;
}

const INPUT = "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm";

export function ShippingSettingsCard({ siteId }: { siteId: number }) {
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();
  const { locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const headers = { "X-Tenant-ID": activeTenantId?.toString() ?? "" };

  const [form, setForm] = useState<ShippingSettings | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShippingDestination[]>([]);
  const [saving, setSaving] = useState(false);
  const [changingOrigin, setChangingOrigin] = useState(false);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    request<ShippingSettings>(`/sites/${siteId}/shipping-settings`, { headers }, token)
      .then((res) => {
        if (!cancelled && res.data) setForm(res.data);
      })
      .catch(() => {
        // Older API or no access: the card stays hidden.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeTenantId, siteId]);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      request<ShippingDestination[]>(`/sites/${siteId}/shipping-settings/destinations?q=${encodeURIComponent(query)}`, { headers }, token)
        .then((res) => {
          if (!cancelled) setResults(res.data ?? []);
        })
        .catch((err: any) => pushToast(err?.message || tr("Gagal mencari wilayah.", "Area search failed."), "error"));
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Hidden until the platform has a shipping API key.
  if (!form || !form.provider_ready) return null;

  const set = (patch: Partial<ShippingSettings>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const incomplete = form.enabled && (!form.origin_id || form.couriers.length === 0);
  const searching = changingOrigin || !form.origin_id;
  const stopSearching = () => {
    setChangingOrigin(false);
    setQuery("");
    setResults([]);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await request<ShippingSettings>(
        `/sites/${siteId}/shipping-settings`,
        { method: "PUT", headers, body: JSON.stringify(form) },
        token
      );
      if (res.data) setForm(res.data);
      pushToast(tr("Pengaturan ongkir disimpan.", "Shipping settings saved."), "success");
    } catch (err: any) {
      pushToast(err?.message || tr("Gagal menyimpan.", "Failed to save."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Ongkir otomatis", "Automatic shipping rates")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!form.plan_allowed && (
          <p className="text-xs text-amber-600">
            {tr("Fitur ini tersedia untuk paket berbayar. Tanpa itu, ongkir diisi manual per pesanan.", "This needs a paid plan. Without it you set the fee per order.")}
          </p>
        )}
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={form.enabled} disabled={!form.plan_allowed && !form.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
          <span className="text-sm font-semibold">{tr("Hitung ongkir saat pembeli checkout", "Price shipping at checkout")}</span>
        </label>

        <div>
          <label className="text-xs font-semibold">{tr("Lokasi asal (alamat tokomu)", "Ships from (your store's location)")}</label>
          {form.origin_label && (
            <div className="flex items-start justify-between gap-2 text-sm">
              <span>{form.origin_label}</span>
              <button type="button" className="shrink-0 text-xs underline cursor-pointer" onClick={() => (searching ? stopSearching() : setChangingOrigin(true))}>
                {searching ? tr("Batal", "Cancel") : tr("Ganti lokasi asal", "Change origin")}
              </button>
            </div>
          )}
          {searching && (
            <input
              className={INPUT}
              value={query}
              placeholder={tr("Cari kecamatan atau kode pos toko", "Search your store's district or postal code")}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <p className="text-[11px] text-muted-foreground mt-1">
            {tr("Tujuan tidak diatur di sini. Pembeli memilihnya sendiri saat checkout.", "The destination isn't set here. Buyers choose it themselves at checkout.")}
          </p>
          {results.length > 0 && (
            <ul className="max-h-40 overflow-y-auto rounded-lg border border-border text-sm">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className="w-full px-2.5 py-1.5 text-left hover:bg-muted"
                    onClick={() => {
                      set({ origin_id: r.id, origin_label: r.label });
                      stopSearching();
                    }}
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold">{tr("Kurir", "Couriers")}</label>
          <div className="flex flex-wrap gap-3">
            {form.supported_couriers.map((c) => (
              <label key={c} className="flex items-center gap-1.5 text-sm uppercase">
                <input
                  type="checkbox"
                  checked={form.couriers.includes(c)}
                  onChange={(e) => set({ couriers: e.target.checked ? [...form.couriers, c] : form.couriers.filter((x) => x !== c) })}
                />
                {c}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">{tr("Berat bawaan per barang (gram)", "Default item weight (grams)")}</label>
          <input
            type="number"
            min={1}
            max={100000}
            className={INPUT}
            value={form.default_weight_grams}
            onChange={(e) => set({ default_weight_grams: Number(e.target.value) || 0 })}
          />
          <p className="text-[11px] text-muted-foreground mt-1">
            {tr("Dipakai untuk barang yang beratnya belum diisi di Katalog.", "Used for items without a weight in the Catalog.")}
          </p>
        </div>

        <Button onClick={save} disabled={saving || incomplete}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {tr("Simpan ongkir", "Save shipping")}
        </Button>
      </CardContent>
    </Card>
  );
}
