"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { request } from "@/lib/api/client";

interface CatalogItem {
  id: string;
  name: string;
  price: number | null;
  available: boolean;
}

interface Line {
  key: number;
  custom: boolean;
  baseId: string;
  name: string;
  qty: string;
  price: string;
}

export interface ManualOrderSite {
  id: number;
  name: string;
}

const fmtIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

/** Flattens menu/catalog categories into a pick list. Prices here are only a preview; the server prices the order. */
function extractCatalog(content: unknown): CatalogItem[] {
  const out: CatalogItem[] = [];
  const root = (content ?? {}) as Record<string, any>;
  for (const key of ["menu", "catalog"]) {
    const cats = root[key]?.categories;
    if (!Array.isArray(cats)) continue;
    for (const cat of cats) {
      if (!Array.isArray(cat?.items)) continue;
      for (const it of cat.items) {
        if (!it || typeof it.id !== "string" || !it.id || typeof it.name !== "string") continue;
        const promo = typeof it.promo_price_amount === "number" && it.promo_price_amount > 0 ? it.promo_price_amount : null;
        const base = typeof it.price_amount === "number" && it.price_amount > 0 ? it.price_amount : null;
        out.push({
          id: it.id,
          name: it.name,
          price: promo != null && (base == null || promo < base) ? promo : base,
          available: it.is_available !== false,
        });
      }
    }
  }
  return out;
}

let lineSeq = 0;
const newLine = (custom = false): Line => ({ key: ++lineSeq, custom, baseId: "", name: "", qty: "1", price: "" });

const inputCls = "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm";

export function ManualOrderDialog({
  token,
  tenantId,
  sites,
  fixedSiteId,
  locale,
  onClose,
  onCreated,
  onError,
}: {
  token: string;
  tenantId: number;
  sites: ManualOrderSite[];
  fixedSiteId?: number;
  locale: string;
  onClose: () => void;
  onCreated: (order: unknown) => void;
  onError: (message: string) => void;
}) {
  const en = locale === "en";
  const [siteId, setSiteId] = useState<number | null>(fixedSiteId ?? sites[0]?.id ?? null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [fee, setFee] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const effectiveSiteId = fixedSiteId ?? siteId;

  useEffect(() => {
    if (!effectiveSiteId) return;
    let cancelled = false;
    setLoadingCatalog(true);
    request<any>(`/sites/${effectiveSiteId}/content`, { headers: { "X-Tenant-ID": String(tenantId) } }, token)
      .then((res) => {
        if (!cancelled) setCatalog(extractCatalog(res.data?.content));
      })
      .catch(() => {
        if (!cancelled) setCatalog([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCatalog(false);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSiteId, tenantId, token]);

  const byId = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);

  const patchLine = (key: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const preview = lines.reduce((sum, l) => {
    const q = Number(l.qty);
    if (!Number.isFinite(q) || q < 1) return sum;
    if (l.custom) {
      const p = Number(l.price);
      return Number.isFinite(p) && p >= 0 ? sum + p * q : sum;
    }
    const price = byId.get(l.baseId)?.price;
    return price ? sum + price * q : sum;
  }, 0);
  const feeNum = fee.trim() === "" ? null : Number(fee);
  const feeValid = feeNum == null || (Number.isFinite(feeNum) && feeNum >= 0 && feeNum <= 100_000_000);

  const submit = async () => {
    setFormError("");
    if (!effectiveSiteId) return setFormError(en ? "Choose a website" : "Pilih website");
    if (name.trim().length < 2) return setFormError(en ? "Enter the buyer's name" : "Isi nama pembeli");
    if (!phone.trim()) return setFormError(en ? "Enter the buyer's phone" : "Isi nomor telepon pembeli");
    if (!feeValid) return setFormError(en ? "Invalid shipping fee" : "Ongkos kirim tidak valid");
    const items = [];
    for (const l of lines) {
      const qty = Number(l.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 10000) return setFormError(en ? "Quantity must be 1–10000" : "Jumlah harus 1–10000");
      if (l.custom) {
        const price = Number(l.price);
        if (!l.name.trim()) return setFormError(en ? "Name the custom item" : "Isi nama item kustom");
        if (l.price.trim() === "" || !Number.isInteger(price) || price < 0) return setFormError(en ? "Enter a valid price" : "Isi harga yang valid");
        items.push({ custom: true, name: l.name.trim(), qty, price_amount: price });
      } else {
        if (!l.baseId) return setFormError(en ? "Choose a product for every line" : "Pilih produk di setiap baris");
        items.push({ base_id: l.baseId, qty });
      }
    }
    try {
      setSaving(true);
      const res = await request<unknown>(
        "/orders/manual",
        {
          method: "POST",
          headers: { "X-Tenant-ID": String(tenantId) },
          body: JSON.stringify({
            site_id: effectiveSiteId,
            customer_name: name.trim(),
            customer_phone: phone.trim(),
            email: email.trim(),
            shipping_address: address.trim(),
            notes: notes.trim(),
            ...(feeNum != null ? { shipping_fee: feeNum } : {}),
            items,
          }),
        },
        token,
      );
      onCreated(res.data);
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : en ? "Failed to create order" : "Gagal membuat pesanan";
      setFormError(msg);
      onError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{en ? "Create order" : "Buat pesanan"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted/50 cursor-pointer" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          {fixedSiteId == null && sites.length > 1 && (
            <label className="block">
              <span className="mb-1 block text-xs opacity-60">Website</span>
              <select
                className={inputCls}
                value={siteId ?? ""}
                onChange={(e) => {
                  setSiteId(Number(e.target.value));
                  setLines([newLine()]);
                }}
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={en ? "Buyer name *" : "Nama pembeli *"} maxLength={255} />
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={en ? "Phone / WhatsApp *" : "Telepon / WhatsApp *"} maxLength={50} inputMode="tel" />
            <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" maxLength={255} type="email" />
            <input className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} placeholder={en ? "Shipping fee (optional)" : "Ongkos kirim (opsional)"} inputMode="numeric" />
          </div>
          <textarea className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={en ? "Shipping address (leave empty for pickup)" : "Alamat pengiriman (kosongkan jika ambil di tempat)"} rows={2} maxLength={500} />
          <textarea className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={en ? "Notes" : "Catatan"} rows={2} maxLength={2000} />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold opacity-70">{en ? "Items" : "Item"}</span>
              {loadingCatalog && <Loader2 className="h-3.5 w-3.5 animate-spin opacity-60" />}
            </div>
            <div className="space-y-2">
              {lines.map((l) => (
                <div key={l.key} className="rounded-xl border border-border/70 p-2">
                  <div className="flex gap-2">
                    {l.custom ? (
                      <input className={inputCls} value={l.name} onChange={(e) => patchLine(l.key, { name: e.target.value })} placeholder={en ? "Item name" : "Nama item"} maxLength={200} />
                    ) : (
                      <select className={inputCls} value={l.baseId} onChange={(e) => patchLine(l.key, { baseId: e.target.value })}>
                        <option value="">{en ? "Choose product…" : "Pilih produk…"}</option>
                        {catalog.map((c) => (
                          <option key={c.id} value={c.id} disabled={!c.available}>
                            {c.name}{c.price ? ` — ${fmtIDR(c.price)}` : ""}{!c.available ? (en ? " (sold out)" : " (habis)") : ""}
                          </option>
                        ))}
                      </select>
                    )}
                    <input className={`${inputCls} w-20 shrink-0`} value={l.qty} onChange={(e) => patchLine(l.key, { qty: e.target.value })} inputMode="numeric" aria-label="Qty" />
                    {l.custom && (
                      <input className={`${inputCls} w-32 shrink-0`} value={l.price} onChange={(e) => patchLine(l.key, { price: e.target.value })} placeholder={en ? "Unit price" : "Harga satuan"} inputMode="numeric" />
                    )}
                    <button
                      type="button"
                      onClick={() => setLines((prev) => (prev.length > 1 ? prev.filter((x) => x.key !== l.key) : prev))}
                      className="shrink-0 rounded-lg p-1.5 hover:bg-muted/50 cursor-pointer"
                      aria-label={en ? "Remove line" : "Hapus baris"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <label className="mt-1.5 flex items-center gap-2 text-xs opacity-70">
                    <input
                      type="checkbox"
                      checked={l.custom}
                      onChange={(e) => patchLine(l.key, { custom: e.target.checked, baseId: "", name: "", price: "" })}
                    />
                    {en ? "Custom item (own price, stock not reduced)" : "Item kustom (harga sendiri, stok tidak berkurang)"}
                  </label>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setLines((prev) => (prev.length < 100 ? [...prev, newLine()] : prev))}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted/50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {en ? "Add item" : "Tambah item"}
            </button>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <span className="text-xs opacity-60">{en ? "Estimated subtotal (final price is set by the server)" : "Perkiraan subtotal (harga final dihitung server)"}</span>
            <strong>{fmtIDR(preview)}</strong>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-border px-3 py-2 text-sm cursor-pointer hover:bg-muted/50">
              {en ? "Cancel" : "Batal"}
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={saving || !effectiveSiteId}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {en ? "Create order" : "Buat pesanan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
