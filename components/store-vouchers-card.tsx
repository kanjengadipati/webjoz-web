"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, TicketPercent, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, Input, Switch } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import {
  createSiteVoucher,
  deleteSiteVoucher,
  listSiteVouchers,
  updateSiteVoucher,
  type SiteVoucher,
  type VoucherCurrencyScope,
  type VoucherDiscountType,
} from "@/lib/vouchers";

interface StoreVouchersCardProps {
  siteId: number;
  tenantId: number;
  token: string;
}

const EMPTY_FORM = {
  code: "",
  description: "",
  discount_type: "percent" as VoucherDiscountType,
  discount_value: "",
  currency_scope: "both" as VoucherCurrencyScope,
  min_amount: "0",
  max_discount: "0",
  max_uses: "0",
  active: true,
  valid_from: "",
  valid_until: "",
};

function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function toIsoDate(val: string, endOfDay = false): string | null {
  if (!val) return null;
  return `${val}T${endOfDay ? "23:59:59" : "00:00:00"}Z`;
}

function formatCurrencyBadge(scope: VoucherCurrencyScope): string {
  if (scope === "idr") return "IDR";
  if (scope === "usd") return "USD";
  return "IDR + USD";
}

function formatDiscountSummary(v: SiteVoucher): string {
  if (v.discount_type === "percent") return `${v.discount_value}%`;
  if (v.currency_scope === "usd") return `$${v.discount_value}`;
  return `Rp ${v.discount_value.toLocaleString("id-ID")}`;
}

export function StoreVouchersCard({ siteId, tenantId, token }: StoreVouchersCardProps) {
  const { locale } = useI18n();
  const isEN = locale === "en";
  const { pushToast } = useToast();

  const [vouchers, setVouchers] = useState<SiteVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<SiteVoucher | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listSiteVouchers(siteId, tenantId, token);
      setVouchers(rows);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : isEN ? "Failed to load vouchers" : "Gagal memuat voucher", "error");
    } finally {
      setLoading(false);
    }
  }, [siteId, tenantId, token, pushToast, isEN]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (v: SiteVoucher) => {
    setEditing(v);
    setForm({
      code: v.code,
      description: v.description,
      discount_type: v.discount_type,
      discount_value: String(v.discount_value),
      currency_scope: v.currency_scope,
      min_amount: String(v.min_amount ?? 0),
      max_discount: String(v.max_discount ?? 0),
      max_uses: String(v.max_uses ?? 0),
      active: v.active,
      valid_from: toDateInput(v.valid_from),
      valid_until: toDateInput(v.valid_until),
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const val = Number(form.discount_value);
    if (!form.code.trim()) {
      pushToast(isEN ? "Voucher code is required" : "Kode voucher wajib diisi", "error");
      return;
    }
    if (!Number.isFinite(val) || val <= 0) {
      pushToast(isEN ? "Discount value must be greater than 0" : "Nilai diskon harus lebih dari 0", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discount_type: form.discount_type,
        discount_value: val,
        currency_scope: form.currency_scope,
        min_amount: Number(form.min_amount) || 0,
        max_discount: Number(form.max_discount) || 0,
        max_uses: Number(form.max_uses) || 0,
        active: form.active,
        valid_from: toIsoDate(form.valid_from, false),
        valid_until: toIsoDate(form.valid_until, true),
      };
      if (editing) {
        await updateSiteVoucher(siteId, editing.id, tenantId, token, payload);
        pushToast(isEN ? "Voucher updated" : "Voucher diperbarui", "success");
      } else {
        await createSiteVoucher(siteId, tenantId, token, payload);
        pushToast(isEN ? "Voucher created" : "Voucher dibuat", "success");
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : isEN ? "Failed to save voucher" : "Gagal menyimpan voucher", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (v: SiteVoucher) => {
    try {
      await updateSiteVoucher(siteId, v.id, tenantId, token, {
        code: v.code,
        description: v.description,
        discount_type: v.discount_type,
        discount_value: v.discount_value,
        currency_scope: v.currency_scope,
        min_amount: v.min_amount,
        max_discount: v.max_discount,
        max_uses: v.max_uses,
        active: !v.active,
        valid_from: v.valid_from,
        valid_until: v.valid_until,
      });
      await load();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : isEN ? "Failed to update status" : "Gagal mengubah status", "error");
    }
  };

  const handleDelete = async (v: SiteVoucher) => {
    try {
      await deleteSiteVoucher(siteId, v.id, tenantId, token);
      pushToast(isEN ? "Voucher deleted" : "Voucher dihapus", "success");
      await load();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : isEN ? "Failed to delete voucher" : "Gagal menghapus voucher", "error");
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <TicketPercent className="size-4 text-primary" />
          {isEN ? "Store Vouchers" : "Voucher Toko"}
        </CardTitle>
        <Button size="sm" onClick={openCreate}>
          <Plus className="size-3.5 mr-1" />
          {isEN ? "Create Voucher" : "Buat Voucher"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {isEN
            ? "Create discount vouchers for your customers (supports IDR and USD)."
            : "Buat kode voucher diskon untuk pelanggan toko Anda (mendukung IDR dan USD)."}
        </p>

        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          </div>
        ) : vouchers.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-xl">
            {isEN ? "No vouchers yet." : "Belum ada voucher."}
          </p>
        ) : (
          <div className="divide-y divide-border/60 rounded-xl border border-border overflow-hidden">
            {vouchers.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-foreground">{v.code}</span>
                    <Badge variant="secondary">{formatDiscountSummary(v)}</Badge>
                    <Badge variant="outline">{formatCurrencyBadge(v.currency_scope)}</Badge>
                  </div>
                  {v.description && (
                    <p className="text-[11px] text-muted-foreground truncate">{v.description}</p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    {isEN ? "Used" : "Terpakai"}: {v.used_count}/{v.max_uses > 0 ? v.max_uses : "∞"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch checked={v.active} onCheckedChange={() => void handleToggleActive(v)} />
                  <Button variant="ghost" size="icon" onClick={() => openEdit(v)} aria-label="Edit">
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => void handleDelete(v)} aria-label="Delete">
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={
            editing
              ? isEN ? "Edit Voucher" : "Edit Voucher"
              : isEN ? "Create Store Voucher" : "Buat Voucher Toko"
          }
          size="xl"
          className="max-w-2xl"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)} disabled={saving}>
                {isEN ? "Cancel" : "Batal"}
              </Button>
              <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
                {saving && <Loader2 className="size-3.5 animate-spin mr-1.5" />}
                {isEN ? "Save" : "Simpan"}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Voucher Code" : "Kode Voucher"} *</label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="HEMAT20"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Currency" : "Mata Uang"}</label>
                <select
                  value={form.currency_scope}
                  onChange={(e) => setForm({ ...form, currency_scope: e.target.value as VoucherCurrencyScope })}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="both">IDR + USD</option>
                  <option value="idr">IDR</option>
                  <option value="usd">USD</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">{isEN ? "Description" : "Deskripsi"}</label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={isEN ? "Discount for returning customers" : "Diskon untuk pelanggan setia"}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Discount Type" : "Tipe Diskon"}</label>
                <select
                  value={form.discount_type}
                  onChange={(e) => setForm({ ...form, discount_type: e.target.value as VoucherDiscountType })}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="percent">{isEN ? "Percent (%)" : "Persen (%)"}</option>
                  <option value="fixed">{isEN ? "Fixed Amount" : "Nominal Tetap"}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Discount Value" : "Nilai Diskon"} *</label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={form.discount_value}
                  onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                  placeholder={form.discount_type === "percent" ? "20" : form.currency_scope === "usd" ? "5" : "15000"}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Min. Spend" : "Min. Belanja"}</label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={form.min_amount}
                  onChange={(e) => setForm({ ...form, min_amount: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Max Discount" : "Maks. Diskon"}</label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={form.max_discount}
                  onChange={(e) => setForm({ ...form, max_discount: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Max Uses (0=unlimited)" : "Kuota (0=bebas)"}</label>
                <Input
                  type="number"
                  min="0"
                  value={form.max_uses}
                  onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Valid From" : "Berlaku Dari"}</label>
                <Input
                  type="date"
                  value={form.valid_from}
                  onChange={(e) => setForm({ ...form, valid_from: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{isEN ? "Valid Until" : "Berlaku Hingga"}</label>
                <Input
                  type="date"
                  value={form.valid_until}
                  onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
                />
              </div>
            </div>
          </div>
        </Dialog>
      </CardContent>
    </Card>
  );
}
