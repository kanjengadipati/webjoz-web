"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams } from "next/navigation";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";
import { SitePageShell } from "@/components/site-page-shell";
import { SparkleGenAI } from "@/components/sparkle-icon";
import { PageLoading, Switch } from "webjoz-ui";
import Link from "next/link";
import { NotificationsBell } from "@/components/notifications-bell";
import {
  ChevronLeft, ShoppingBag, ClipboardList,
  Utensils, CreditCard, Truck, RotateCcw, Plus, X, Upload,
} from "lucide-react";
import { SparkleIcon } from "@/components/sparkle-icon";
import { useI18n } from "@/lib/i18n/context";
import { PAYMENT_METHOD_ORDER, paymentBlockTitle, paymentMethodDefaultLabel, paymentMethodDetailPlaceholder, paymentMethodImageField, paymentMethodTypeLabel } from "@/lib/payment-methods";
import { decodeSiteId } from "@/lib/sqids";
import { useContentSave } from "@/lib/use-content-save";
import { LayoutVariantCard } from "./LayoutVariantCard";
import { ContentLoadError, SaveStatusControls } from "@/components/save-status";
import { SitePreviewButton } from "@/components/site-preview-button";
import { PortfolioPublishButton as SitePublishButton } from "../portfolio/PortfolioPublishButton";
import { isPaidPlan } from "@/lib/plan";
import { PaymentMethodsNote } from "@/components/payment-methods-note";
import { MenuCatalogForm } from "@/components/menu-catalog-form";
import { CatalogImportDialog } from "@/components/catalog-import-dialog";
import type { StockSyncEntry } from "@/lib/catalog-import";
import { StockContext } from "@/components/stock-context";
import type { StockMap } from "@/lib/stock";
import { setSidebarAiRewrite } from "@/components/sidebar-field";
import FileUpload from "@/components/file-upload";
import type { PaymentConfig, PaymentMethod } from "@/components/templates/types";

export default function KatalogManagerPage() {
  const { id } = useParams();
  const token = useAuthToken();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const isPremium = isPaidPlan(activeTenant?.tenant?.plan);

  const siteId = decodeSiteId(id as string);
  const tenantHeaders = useMemo(() => ({ "X-Tenant-ID": activeTenantId?.toString() ?? "" }), [activeTenantId]);

  // sectionKey is detected from the site's existing content
  const [sectionKey, setSectionKey] = useState<"catalog" | "menu">("catalog");
  const [sectionData, setSectionData] = useState<any>({});

  // Payment methods & shipping config (display block in the cart drawer)
  const [payments, setPayments] = useState<PaymentConfig>({});
  const paymentsRef = useRef<PaymentConfig>({});

  const sectionDataRef = useRef<any>({});

  const [designToken, setDesignToken] = useState<Record<string, any> | null>(null);
  const [savingVariant, setSavingVariant] = useState(false);

  // AI description state
  const [aiLoadingDesc, setAiLoadingDesc] = useState<string | null>(null);
  const [aiPromptModal, setAiPromptModal] = useState<{
    label: string;
    resolve: (val: string | null) => void;
  } | null>(null);
  const [aiPromptInput, setAiPromptInput] = useState("");
  const [upgradePromptOpen, setUpgradePromptOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Per-item stock (seller side). Missing id = unlimited.
  const [stock, setStock] = useState<StockMap>({});
  const loadStock = useCallback(async () => {
    if (!token || !activeTenantId) return;
    try {
      const res = await request<Array<{ item_id: string; qty: number }>>(`/sites/${siteId}/stock`, { headers: tenantHeaders }, token);
      const map: StockMap = {};
      for (const row of res.data ?? []) map[row.item_id] = row.qty;
      setStock(map);
    } catch {
      // Stock is optional; the catalog still works without it.
    }
  }, [token, activeTenantId, siteId, tenantHeaders]);
  useEffect(() => {
    void loadStock();
  }, [loadStock]);
  const setItemStock = useCallback(
    async (itemId: string, qty: number | null) => {
      if (!token) return;
      try {
        const path = `/sites/${siteId}/stock/${encodeURIComponent(itemId)}`;
        if (qty === null) {
          await request(path, { method: "DELETE", headers: tenantHeaders }, token);
        } else {
          await request(path, { method: "PUT", headers: tenantHeaders, body: JSON.stringify({ qty }) }, token);
        }
        setStock((prev) => {
          const next = { ...prev };
          if (qty === null) delete next[itemId];
          else next[itemId] = qty;
          return next;
        });
      } catch (err) {
        pushToast(err instanceof Error ? err.message : "Gagal menyimpan stok", "error");
        void loadStock();
      }
    },
    [token, siteId, tenantHeaders, pushToast, loadStock],
  );
  const stockCtxValue = useMemo(() => ({ stock, setItemStock }), [stock, setItemStock]);

  const { queue, status, loadState, reload, saveNow, setSectionVariant, hasUnpublished, markPublished } = useContentSave(
    siteId,
    token,
    activeTenantId,
    (content, data) => {
      setDesignToken(data.design_token ?? null);
      const paymentsData = (content.payments && typeof content.payments === "object" ? content.payments : {}) as PaymentConfig;
      setPayments(paymentsData);
      paymentsRef.current = paymentsData;
      const key = content.menu && !content.catalog ? "menu" : "catalog";
      setSectionKey(key);
      setSectionData(content[key] ?? {});
      sectionDataRef.current = content[key] ?? {};
    },
    (err) => pushToast((err instanceof Error && err.message) || t("dashboard.sitesKatalog.saveFailed", "Gagal menyimpan perubahan."), "error"),
  );

  const changeVariant = async (variant: string) => {
    const previous = designToken;
    if (variant === (previous?.layout?.section_variants?.[sectionKey] ?? "grid")) return;
    setSavingVariant(true);
    setDesignToken({
      ...previous,
      layout: {
        ...previous?.layout,
        section_variants: { ...previous?.layout?.section_variants, [sectionKey]: variant },
      },
    });
    try {
      setDesignToken(await setSectionVariant(sectionKey, variant));
      pushToast(tr("Tampilan disimpan ke draf.", "Layout saved to draft."), "success");
    } catch (err: any) {
      setDesignToken(previous);
      pushToast(
        err?.code === "ERR_CONTENT_CONFLICT"
          ? tr("Situs diubah di tempat lain. Muat ulang lalu pilih lagi.", "The site was changed elsewhere. Reload and choose again.")
          : tr("Tampilan belum tersimpan. Coba pilih lagi.", "Layout was not saved. Choose it again."),
        "error",
      );
    } finally {
      setSavingVariant(false);
    }
  };

  const updateField = useCallback((_section: string, key: string, val: any) => {
    const next = { ...sectionDataRef.current, [key]: val };
    sectionDataRef.current = next;
    setSectionData(next);
    queue.set(sectionKey, next);
  }, [queue, sectionKey]);

  useEffect(() => {
    if (!token || !activeTenantId || !siteId) {
      setSidebarAiRewrite(null);
      return;
    }

    setSidebarAiRewrite(async (section: string, fieldKey: string, currentValue: string) => {
      try {
        const res = await request<any>(
          "/ai/regenerate-section",
          {
            method: "POST",
            headers: tenantHeaders,
            body: JSON.stringify({
              site_id: siteId,
              section: sectionKey,
              instructions: `Fokus tulis ulang hanya untuk field "${fieldKey}" agar lebih menarik, alami, informatif, dan menggugah selera. Teks saat ini: "${currentValue}". Pertahankan panjang kalimat yang proporsional. Jaga field lain tetap sama persis.`,
              tenant_id: activeTenantId,
            }),
          },
          token
        );

        if (res.status !== "success") {
          throw new Error(res.message || "AI gagal memproses.");
        }

        const updated = res.data?.section !== undefined ? res.data.section : res.data;
        if (!updated) {
          throw new Error(locale === "en" ? "No result from AI." : "Tidak ada hasil dari AI.");
        }

        const keys = fieldKey.split(".");
        let result: any = updated;
        for (const k of keys) {
          if (result == null) break;
          result = result[k];
        }

        if (typeof result !== "string" || !result.trim()) {
          throw new Error("Field tidak ditemukan dalam hasil AI.");
        }

        return result;
      } catch (err: any) {
        throw err;
      }
    });

    return () => {
      setSidebarAiRewrite(null);
    };
  }, [token, activeTenantId, siteId, sectionKey, tenantHeaders]);

  const commitPayments = useCallback((next: PaymentConfig) => {
    paymentsRef.current = next;
    setPayments(next);
    queue.set("payments", next);
  }, [queue]);

  const updatePayments = useCallback((patch: Partial<PaymentConfig>) => {
    commitPayments({ ...paymentsRef.current, ...patch });
  }, [commitPayments]);

  const updatePaymentMethod = useCallback((idx: number, key: keyof PaymentMethod, val: string) => {
    const methods = [...(paymentsRef.current.methods ?? [])];
    const current = methods[idx];
    if (!current) return;
    if (key === "type" && !(current.label || "").trim()) {
      methods[idx] = { ...current, type: val, label: paymentMethodDefaultLabel(t, val) } as PaymentMethod;
    } else {
      methods[idx] = { ...current, [key]: val } as PaymentMethod;
    }
    commitPayments({ ...paymentsRef.current, methods });
  }, [commitPayments, t]);

  const addPaymentMethod = useCallback(() => {
    updatePayments({ methods: [...(paymentsRef.current.methods ?? []), { type: "transfer", label: "", detail: "" }] });
  }, [updatePayments]);

  const removePaymentMethod = useCallback((idx: number) => {
    updatePayments({ methods: (paymentsRef.current.methods ?? []).filter((_, i) => i !== idx) });
  }, [updatePayments]);

  const renderMethodField = (method: PaymentMethod, idx: number) => {
    const img = paymentMethodImageField(t, method.type);
    if (img) {
      return (
        <FileUpload
          label={img.label}
          value={method.image ?? ""}
          onChange={(val) => updatePaymentMethod(idx, "image", val)}
          placeholder={img.placeholder}
          maxWidth={800}
          maxHeight={800}
          quality={0.85}
          previewSize="sm"
          objectFit="contain"
        />
      );
    }
    return (
      <input
        type="text"
        value={method.detail ?? ""}
        onChange={(e) => updatePaymentMethod(idx, "detail", e.target.value)}
        placeholder={paymentMethodDetailPlaceholder(t, method.type)}
        className="w-full flex-1 px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
      />
    );
  };

  // AI item description handler
  const handleAiItemDescription = useCallback(async (
    catIdx: number, itemIdx: number, itemName: string, catName: string, imageUrl?: string
  ) => {
    if (!token || !activeTenantId) return;
    const customPrompt = await new Promise<string | null>((resolve) => {
      setAiPromptInput("");
      setAiPromptModal({ label: `${t("dashboard.sitesKatalog.aiPromptLabelPrefix", "Deskripsi")}: ${itemName || `${t("dashboard.sitesKatalog.itemFallback", `Item #${itemIdx + 1}`, { number: String(itemIdx + 1) })}`}`, resolve });
    });
    if (customPrompt === null) return;

    const loadKey = `${catIdx}_${itemIdx}`;
    setAiLoadingDesc(loadKey);
    const itemId = sectionDataRef.current?.categories?.[catIdx]?.items?.[itemIdx]?.id;
    try {
      // AI membaca konten dari server, jadi simpan dulu perubahan yang tertunda.
      await queue.flush();
      const imageContext = imageUrl ? ` Gambar item: ${imageUrl}` : "";
      const instructions = `Fokus hanya pada deskripsi item "${itemName}" di kategori "${catName}". Buat deskripsi menarik dan informatif, 1-3 kalimat. Jaga field lain tetap sama.${imageContext}${customPrompt.trim() ? ` Instruksi tambahan: "${customPrompt}"` : ""}`;
      const res = await request<any>("/ai/regenerate-section", {
        method: "POST",
        body: JSON.stringify({ site_id: siteId, section: sectionKey, instructions, tenant_id: activeTenantId, image_url: imageUrl }),
      }, token);

      if (res.status === "success" && res.data?.section) {
        const sameItem = (it: any) => (itemId ? it.id === itemId : it.name === itemName);
        const description = (res.data.section.categories ?? []).flatMap((c: any) => c.items ?? []).find(sameItem)?.description;
        if (description) {
          const categories = (sectionDataRef.current.categories ?? []).map((c: any) => ({
            ...c,
            items: (c.items ?? []).map((it: any) => (sameItem(it) ? { ...it, description } : it)),
          }));
          updateField(sectionKey, "categories", categories);
        }
      }
    } catch (err: any) {
      if (err?.code === "ERR_PLAN_LIMIT" || err?.code === "ERR_USAGE_LIMIT") {
        setUpgradePromptOpen(true);
      } else {
        pushToast(err.message || t("dashboard.sitesKatalog.aiFailed", "Gagal generate dengan AI."), "error");
      }
      throw err;
    } finally {
      setAiLoadingDesc(null);
    }
  }, [token, activeTenantId, siteId, sectionKey, updateField, pushToast, t, queue]);

  const handleImportApply = useCallback(
    async (result: {
      categories: any[];
      addedCount: number;
      updatedCount: number;
      stockEntries: StockSyncEntry[];
    }) => {
      updateField(sectionKey, "categories", result.categories);
      if (!(await queue.flush())) return; // pesan gagal sudah ditampilkan

      // Sync stock in small chunks to avoid overloading the API
      for (let i = 0; i < result.stockEntries.length; i += 5) {
        const chunk = result.stockEntries.slice(i, i + 5);
        await Promise.all(chunk.map((e) => setItemStock(e.itemId, e.qty)));
      }

      const parts: string[] = [];
      if (result.addedCount > 0) parts.push(`${result.addedCount} ${t("dashboard.sitesKatalog.importAddedLabel", "ditambahkan")}`);
      if (result.updatedCount > 0) parts.push(`${result.updatedCount} ${t("dashboard.sitesKatalog.importUpdatedLabel", "diperbarui")}`);
      pushToast(
        t("dashboard.sitesKatalog.importDone", "Impor selesai ({summary}).", {
          summary: parts.join(", ") || t("dashboard.sitesKatalog.importDoneEmpty", "0 perubahan"),
        }),
        "success",
      );
    },
    [queue, updateField, sectionKey, setItemStock, t, pushToast],
  );

  if (loadState === "loading") {
    return <PageLoading message={t("dashboard.sitesKatalog.loading", "Memuat katalog...")} className="min-h-[400px]" />;
  }
  if (loadState === "failed") {
    return <ContentLoadError onRetry={() => void reload()} />;
  }

  const isMenu = sectionKey === "menu";
  const sectionTitle = isMenu ? t("dashboard.sitesKatalog.sectionTitleMenu", "Menu Resto") : t("dashboard.sitesKatalog.sectionTitleCatalog", "Katalog Produk");
  const itemLabel = isMenu ? t("dashboard.sitesKatalog.itemLabelMenu", "menu") : t("dashboard.sitesKatalog.itemLabelCatalog", "produk");
  const SectionIcon = isMenu ? Utensils : ShoppingBag;

  // Calculate statistics
  const categoriesList: any[] = sectionData?.categories ?? [];
  const totalCategories = categoriesList.length;
  const totalItems = categoriesList.reduce((acc, cat) => acc + (cat.items?.length ?? 0), 0);
  const totalAvailable = categoriesList.reduce((acc, cat) => acc + (cat.items?.filter((it: any) => it.is_available !== false && stock[it.id] !== 0).length ?? 0), 0);
  const totalVariantGroups = categoriesList.reduce((acc, cat) => acc + (cat.items?.filter((it: any) => it.variant_groups?.length > 0).length ?? 0), 0);

  return (
    <SitePageShell siteId={siteId} width="wide">

      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl border border-border/80 bg-card shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <Link
            href={`/dashboard/sites/${siteId}`}
            className="flex lg:hidden items-center justify-center w-9 h-9 rounded-xl border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
            title={t("dashboard.sitesKatalog.webLink", "Kembali ke Website")}
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-xs">
            <SectionIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-foreground truncate leading-tight">{sectionTitle}</h1>
            <p className="text-xs text-muted-foreground truncate">{tr("Tersimpan sebagai draf", "Saved as a draft")}</p>
          </div>
        </div>

        {/* Orders shortcut, import, save status & manual save button */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> {t("dashboard.sitesKatalog.importButton", "Impor CSV/Excel")}
          </button>
          <Link
            href={`/dashboard/sites/${siteId}/orders`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors"
          >
            <ClipboardList className="w-3.5 h-3.5" /> {t("dashboard.sitesKatalog.viewOrders", "Lihat Pesanan")}
          </Link>
          <span className="hidden md:inline-flex">
            <NotificationsBell />
          </span>
          <SaveStatusControls status={status} onSave={() => void queue.flush()} onReload={() => void reload()} />
        </div>
      </div>

      {/* Harga dan stok yang dilihat pembeli baru berubah setelah diterapkan (stok langsung). */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {tr(
            "Perubahan produk, harga, tampilan, dan pembayaran baru dilihat pembeli setelah diterapkan. Stok berlaku langsung.",
            "Buyers see product, price, layout, and payment changes only after you apply them. Stock takes effect immediately.",
          )}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-3 shrink-0">
          <SitePreviewButton siteId={siteId} saveNow={saveNow} disabled={status === "conflict"} />
          <SitePublishButton
            siteId={siteId}
            content={queue.getContent()}
            saveNow={saveNow}
            // Muat versi terbaru hanya bila tidak ada ketikan yang akan hilang.
            onConflict={() => { if (!queue.hasUnsaved()) void reload(); }}
            disabled={status === "conflict"}
            unpublished={hasUnpublished}
            onPublished={markPublished}
          />
        </div>
      </div>

      <LayoutVariantCard
        siteId={siteId}
        sectionKey={sectionKey}
        data={sectionData}
        designToken={designToken}
        onChange={(variant) => void changeVariant(variant)}
        saving={savingVariant}
        disabled={status === "conflict"}
      />

      {/* Quick Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("dashboard.sitesKatalog.statCategories", "Kategori")}</span>
          <p className="text-xl sm:text-2xl font-black text-foreground">{totalCategories}</p>
        </div>
        <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("dashboard.sitesKatalog.statTotalItems", "Total Produk")}</span>
          <p className="text-xl sm:text-2xl font-black text-foreground">{totalItems}</p>
        </div>
        <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("dashboard.sitesKatalog.statAvailable", "Tersedia")}</span>
          <p className="text-xl sm:text-2xl font-black text-emerald-500">{totalAvailable}</p>
        </div>
        <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("dashboard.sitesKatalog.statVariants", "Varian / Opsi")}</span>
          <p className="text-xl sm:text-2xl font-black text-primary">{totalVariantGroups}</p>
        </div>
      </div>

      {/* Reused MenuCatalogForm in Page Mode */}
      <StockContext.Provider value={stockCtxValue}>
      <MenuCatalogForm
        sectionKey={sectionKey}
        sectionTitle={sectionTitle}
        itemLabel={itemLabel}
        hasPrice={!isMenu}
        hasBadge={true}
        data={sectionData}
        updateField={updateField}
        onAiDescription={isPremium ? handleAiItemDescription : undefined}
        aiLoadingDesc={aiLoadingDesc}
        isPremium={isPremium}
        onUpgradeRequired={() => setUpgradePromptOpen(true)}
        mode="page"
      />
      </StockContext.Provider>

      {/* Payment & Shipping config — display block in the cart drawer */}
      <div className="p-5 rounded-3xl border border-border/80 bg-card shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-xs">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-foreground leading-tight">
              {t("dashboard.sitesKatalog.paymentTitle", "Metode Pembayaran & Pengiriman")}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("dashboard.sitesKatalog.paymentSubtitle", "Tampilkan info pembayaran dan pengiriman di keranjang pesanan pengunjung. Belum perlu integrasi payment gateway — cukup info rekening/QRIS statis.")}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/30 px-4 py-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-bold text-foreground">
              {t("dashboard.sitesKatalog.paymentsVisibleLabel", "Tampilkan blok pembayaran & pengiriman")}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {t("dashboard.sitesKatalog.paymentsVisibleHint", "Matikan untuk menyembunyikan info ini dari keranjang dan footer")}
            </p>
          </div>
          <Switch
            size="sm"
            checked={payments.show !== false}
            onCheckedChange={(checked) => updatePayments({ show: checked })}
            className="shrink-0"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            {t("dashboard.sitesKatalog.paymentTitleLabel", "Judul Header")}
          </label>
          <input
            type="text"
            value={payments.title ?? paymentBlockTitle(t)}
            onChange={(e) => updatePayments({ title: e.target.value })}
            className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        {/* Methods list */}
        <div className="space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            {t("dashboard.sitesKatalog.methodsTitle", "Metode Pembayaran")}
          </label>
          <PaymentMethodsNote paid={isPremium} siteId={siteId} />
          {(payments.methods ?? []).map((method: PaymentMethod, idx: number) => (
            <div key={idx} className="flex flex-col sm:flex-row gap-2 p-2.5 rounded-xl border border-border bg-muted/30">
              <select
                value={method.type ?? "transfer"}
                onChange={(e) => updatePaymentMethod(idx, "type", e.target.value)}
                className="w-full sm:w-40 shrink-0 px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
              >
                {PAYMENT_METHOD_ORDER.map((type) => (
                  <option key={type} value={type}>{paymentMethodTypeLabel(t, type)}</option>
                ))}
              </select>
              <input
                type="text"
                value={method.label ?? ""}
                onChange={(e) => updatePaymentMethod(idx, "label", e.target.value)}
                placeholder={t("dashboard.sitesKatalog.methodLabelPlaceholder", "Nama metode (cth. Transfer Bank BCA)")}
                className="w-full sm:w-48 shrink-0 px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
              />
              {renderMethodField(method, idx)}
              <button
                type="button"
                onClick={() => removePaymentMethod(idx)}
                className="self-start sm:self-center p-1.5 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors cursor-pointer"
                title={t("dashboard.sitesKatalog.methodRemove", "Hapus metode")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addPaymentMethod}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t("dashboard.sitesKatalog.methodAdd", "Tambah Metode")}
          </button>
        </div>

        {/* Shipping note */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            <Truck className="w-3 h-3 inline mr-1 -mt-0.5" />
            {t("dashboard.sitesKatalog.shippingTitle", "Info Pengiriman")}
          </label>
          <textarea
            value={payments.shipping_note ?? ""}
            onChange={(e) => updatePayments({ shipping_note: e.target.value })}
            placeholder={t("dashboard.sitesKatalog.shippingNotePlaceholder", "cth. Ongkir menyesuaikan lokasi. Estimasi 1–3 hari kerja.")}
            rows={2}
            className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none resize-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/60"
          />
        </div>

        {/* Return policy */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            <RotateCcw className="w-3 h-3 inline mr-1 -mt-0.5" />
            {t("dashboard.sitesKatalog.returnPolicy", "Kebijakan Retur")}
          </label>
          <textarea
            value={payments.return_policy ?? ""}
            onChange={(e) => updatePayments({ return_policy: e.target.value })}
            placeholder={t("dashboard.sitesKatalog.returnPolicyPlaceholder", "cth. Barang dapat dikembalikan/ditukar dalam 7 hari. Hubungi kami lewat WhatsApp.")}
            rows={2}
            className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-xl text-xs outline-none resize-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/60"
          />
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {t("dashboard.sitesKatalog.paymentHint", "Perubahan tersimpan otomatis. Informasi ini hanya ditampilkan sebagai catatan — pembayaran dikonfirmasi manual lewat WhatsApp.")}
        </p>
      </div>

      {/* AI prompt modal */}
      {aiPromptModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 animate-in fade-in duration-150"
          onClick={() => { aiPromptModal.resolve(null); setAiPromptModal(null); }}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-border bg-card shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <SparkleGenAI className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground leading-tight">{t("dashboard.sitesKatalog.aiModalTitle", "Tulis Deskripsi dengan AI")}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("dashboard.sitesKatalog.aiModalDesc", "Instruksi khusus untuk")} <span className="font-bold text-primary">{aiPromptModal.label}</span>
                </p>
              </div>
            </div>
            <input
              autoFocus
              type="text"
              value={aiPromptInput}
              onChange={(e) => setAiPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { aiPromptModal.resolve(aiPromptInput.trim() || ""); setAiPromptModal(null); }
                if (e.key === "Escape") { aiPromptModal.resolve(null); setAiPromptModal(null); }
              }}
              placeholder={`cth. "Fokus pada bahan premium dan aroma khas yang menggugah selera"`}
              className="w-full px-4 py-3 border border-border bg-muted/40 text-foreground rounded-xl text-xs outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60 transition-all"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => { aiPromptModal.resolve(null); setAiPromptModal(null); }}
                className="flex-1 h-10 rounded-xl border border-border text-muted-foreground text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
              >
                {t("dashboard.sitesKatalog.cancel", "Batal")}
              </button>
              <button
                type="button"
                onClick={() => { aiPromptModal.resolve(aiPromptInput.trim() || ""); setAiPromptModal(null); }}
                className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <SparkleIcon className="w-3.5 h-3.5" /> {t("dashboard.sitesKatalog.generate", "Generate")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade prompt */}
      {upgradePromptOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          onClick={() => setUpgradePromptOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-border bg-card shadow-2xl p-6 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center mx-auto">
              <SparkleGenAI className="w-6 h-6" />
            </div>
            <p className="text-base font-bold text-foreground">{t("dashboard.sitesKatalog.upgradeTitle", "Fitur AI — Plan Pro")}</p>
            <p className="text-xs text-muted-foreground leading-relaxed">{t("dashboard.sitesKatalog.upgradeDesc", "Generate deskripsi otomatis dengan AI tersedia tanpa batas di paket Pro.")}</p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setUpgradePromptOpen(false)}
                className="flex-1 h-10 rounded-xl border border-border text-muted-foreground text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
              >
                {t("dashboard.sitesKatalog.later", "Nanti")}
              </button>
              <Link
                href="/dashboard/upgrade"
                className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center hover:bg-primary/90 transition-all cursor-pointer shadow-sm"
              >
                {t("dashboard.sitesKatalog.upgradeNow", "Upgrade Sekarang")}
              </Link>
            </div>
          </div>
        </div>
      )}
      <CatalogImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        existingCategories={categoriesList}
        defaultCategory={
          isMenu
            ? t("dashboard.sitesKatalog.importDefaultCategoryMenu", "Menu")
            : t("dashboard.sitesKatalog.importDefaultCategoryProducts", "Produk")
        }
        onApply={handleImportApply}
      />
    </SitePageShell>
  );
}
