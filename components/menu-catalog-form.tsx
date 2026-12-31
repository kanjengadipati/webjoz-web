"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  Plus, Trash2, ChevronDown, ChevronUp, GripVertical, Loader2,
  RotateCcw, X, Link as LinkIcon, Image as ImageIcon, Layers,
  SlidersHorizontal, FolderOpen, CheckCircle2, Eye, Search,
} from "lucide-react";
import { SparkleGenAI } from "@/components/sparkle-icon";
import FileUpload, { uploadImageFile } from "@/components/file-upload";
import { ProductQuickView } from "@/components/templates/shared";
import { SidebarField } from "@/components/sidebar-field";
import { useI18n } from "@/lib/i18n/context";
import { formatIdNumber } from "@/lib/utils";
import { useStock } from "@/components/stock-context";
import { useToast } from "@/components/toast-provider";
import { itemKey, searchCatalog } from "@/lib/catalog-search";
import { amountFromDisplay, displayFromAmount, priceMismatch } from "@/lib/price-sync";
import { variantStockKey } from "@/lib/stock";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { reorderCategories, reorderItems, ensureCatId, ensureItemId } from "@/lib/catalog-reorder";
import { useConfirm } from "@/components/confirm-dialog";

// ─── nanoid (inline, tiny — avoids extra dep) ────────────────────────────────────────────
const NANOID_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export function nanoid(size = 10): string {
  let id = "";
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  for (let i = 0; i < size; i++) id += NANOID_CHARS[bytes[i] % NANOID_CHARS.length];
  return id;
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const EMOJI_GROUPS = [
  { name: "dashboard.sitesKatalog.emojiPopular", fallbackName: "Populer & Bisnis", emojis: ["✨", "🔥", "✅", "⭐", "📍", "📦", "💬", "📞", "⏰", "🚀", "💯", "💡", "📢"] },
  { name: "dashboard.sitesKatalog.emojiFood", fallbackName: "Makanan & Minuman", emojis: ["🍕", "🍔", "🍟", "🌭", "🍳", "🍜", "🍣", "🍱", "🧁", "🎂", "🍎", "☕", "🥤", "🍺"] },
  { name: "dashboard.sitesKatalog.emojiServices", fallbackName: "Jasa, Belanja & Produk", emojis: ["🛠️", "🧹", "💈", "💇", "💅", "🧼", "🔑", "🚗", "🏠", "🏢", "🏷️", "🎁", "🛍️", "👕", "👟", "👜", "⌚", "💻", "📱"] },
  { name: "dashboard.sitesKatalog.emojiSymbols", fallbackName: "Simbol & Panah", emojis: ["✔️", "❌", "➕", "➖", "➜", "➔", "⚡", "✦", "❖", "💚", "❤️", "💙", "👍"] },
];

export const MCF_INPUT_BASE =
  "w-full px-3.5 py-2.5 border border-border/80 focus:border-primary/60 rounded-xl text-[13px] outline-none focus:ring-2 focus:ring-primary/20 bg-background text-foreground placeholder:text-muted-foreground/60 transition-all shadow-2xs";

export const MCF_INPUT_LABEL = "text-[11px] uppercase tracking-wider font-bold text-muted-foreground block mb-1.5";

/** Strip AI-generated literal "null" strings */
export const normStr = (v: any): string => {
  if (v === null || v === undefined) return "";
  return String(v).replace(/\bnull\b/gi, "").replace(/^[,\s]+|[,\s]+$/g, "").trim();
};

// ─── AI Field Button ──────────────────────────────────────────────────────────

export interface AiFieldButtonProps {
  onGenerate: () => Promise<void>;
  onUpgradeRequired?: () => void;
  loading: boolean;
  title?: string;
  isPremium?: boolean;
}

export function AiFieldButton({
  onGenerate, onUpgradeRequired, loading, title = "Generate dengan AI",
}: AiFieldButtonProps) {
  const { t } = useI18n();
  const label = title ?? t("dashboard.sitesKatalog.aiGenerateTitle", "Generate dengan AI");
  const handleClick = async () => {
    try { await onGenerate(); }
    catch (err: any) {
      if (err?.code === "ERR_PLAN_LIMIT" || err?.code === "ERR_USAGE_LIMIT") {
        onUpgradeRequired?.();
      }
    }
  };
  return (
    <button
      type="button" onClick={handleClick} disabled={loading} title={label}
      className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 border border-primary/20 transition-all disabled:opacity-40 cursor-pointer text-xs font-semibold"
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <SparkleGenAI className="w-4 h-4" />}
      <span className="text-[11px] hidden sm:inline">{t("dashboard.sitesKatalog.aiGenerateTitle", "Generate AI")}</span>
    </button>
  );
}

// ─── AI Prompt Modal ──────────────────────────────────────────────────────────

export interface AiPromptModalProps {
  label: string;
  imageUrl?: string;
  suggestions?: string[];
  onConfirm: (instructions: string) => void;
  onCancel: () => void;
}

export function AiPromptModal({
  label, imageUrl, suggestions = [], onConfirm, onCancel,
}: AiPromptModalProps) {
  const [input, setInput] = useState("");
  const { t } = useI18n();
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-border bg-card shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/15">
            <SparkleGenAI className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground leading-tight">
              {t("dashboard.sitesEditor.fieldAiTitle", "AI Instructions — {label}", { label })}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("dashboard.sitesEditor.fieldAiDesc")}
            </p>
          </div>
        </div>

        {/* Text input */}
        <input
          autoFocus type="text" value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter")  { onConfirm(input.trim()); }
            if (e.key === "Escape") { onCancel(); }
          }}
          placeholder={t("dashboard.sitesEditor.fieldAiPlaceholder")}
          className="w-full px-4 py-3 border border-border bg-background text-foreground rounded-xl text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/60 transition-all shadow-2xs"
        />

        {/* Image chip — only when item has a photo */}
        {imageUrl && (
          <button
            type="button"
            onClick={() => setInput(t("dashboard.sitesEditor.fieldAiImagePrompt"))}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-primary/30 bg-primary/10 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer text-left"
          >
            <span className="text-base leading-none">📸</span>
            <span>{t("dashboard.sitesEditor.fieldAiImageChip")}</span>
            <span className="ml-auto shrink-0 w-10 h-6 rounded overflow-hidden border border-border">
              <img src={imageUrl} alt="" className="w-full h-full object-cover" />
            </span>
          </button>
        )}

        {/* Quick suggestion chips */}
        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {suggestions.slice(0, 3).map((chip) => (
              <button
                key={chip} type="button" onClick={() => setInput(chip)}
                className="px-2.5 py-1 rounded-full border border-primary/20 bg-primary/10 text-[10px] font-medium text-primary hover:bg-primary/20 transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2.5">
          <button type="button" onClick={onCancel}
            className="flex-1 h-10 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all cursor-pointer"
          >
            {t("dashboard.sitesKatalog.cancel")}
          </button>
          <button type="button" onClick={() => onConfirm(input.trim())}
            className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:brightness-110 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
          >
            <SparkleGenAI className="h-4 w-4" /> {t("dashboard.sitesKatalog.generate")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MenuCatalogForm ──────────────────────────────────────────────────────────

export interface MenuCatalogFormProps {
  sectionKey: "menu" | "catalog";
  sectionTitle: string;
  itemLabel: string;
  hasPrice: boolean;
  hasBadge: boolean;
  data: any;
  updateField: (section: string, key: string, val: any) => void;
  onAiDescription?: (catIdx: number, itemIdx: number, itemName: string, catName: string, imageUrl?: string) => Promise<void>;
  aiLoadingDesc?: string | null;
  isPremium?: boolean;
  onUpgradeRequired?: () => void;
  fieldUndoStacks?: Record<string, string[]>;
  undoField?: (section: string, key: string) => void;
  mode?: "page" | "sidebar";
}

export function MenuCatalogForm({
  sectionKey, sectionTitle, itemLabel, hasPrice, hasBadge,
  data, updateField, onAiDescription, aiLoadingDesc, isPremium, onUpgradeRequired,
  fieldUndoStacks, undoField, mode = "sidebar",
}: MenuCatalogFormProps) {
  const confirm = useConfirm();
  const { t, locale } = useI18n();
  const { pushToast } = useToast();
  const [newItemId, setNewItemId] = useState<string | null>(null);
  const [expandedCat, setExpandedCat] = useState<number | null>(0);
  const [query, setQuery] = useState("");
  // Dihitung saat mengetik kata kunci saja, supaya produk tidak menghilang selagi diedit.
  const [matches, setMatches] = useState<ReturnType<typeof searchCatalog>>(null);
  const [activeEmojiPicker, setActiveEmojiPicker] = useState<{ catIdx: number; itemIdx: number } | null>(null);

  const isPageMode = mode === "page";
  const categories: any[] = data?.categories ?? [];
  const updateCategories = (next: any[]) => updateField(sectionKey, "categories", next);

  const addCategory = () => {
    // Kategori baru tidak cocok dengan kata kunci; kosongkan pencarian supaya terlihat.
    setQuery("");
    setMatches(null);
    const defaultName = t("dashboard.sitesKatalog.defaultCategory", `Kategori ${categories.length + 1}`, { number: String(categories.length + 1) });
    const next = [...categories, { id: nanoid(), name: defaultName, items: [], sort_order: categories.length }];
    updateCategories(next);
    setExpandedCat(next.length - 1);
  };

  const removeCategory = async (catIdx: number) => {
    if (isPageMode) {
      if (!(await confirm({ title: t("dashboard.sitesKatalog.deleteCategoryConfirm", "Hapus kategori ini beserta seluruh isinya?") }))) {
        return;
      }
    }
    updateCategories(categories.filter((_: any, i: number) => i !== catIdx));
    setExpandedCat(null);
  };

  const updateCategoryName = (catIdx: number, name: string) => {
    const next = [...categories];
    next[catIdx] = { ...next[catIdx], name };
    updateCategories(next);
  };

  const addItem = (catIdx: number) => {
    const next = [...categories];
    const existingItems = next[catIdx].items ?? [];
    const itemNumber = existingItems.length + 1;
    const newItem: any = {
      id: nanoid(),
      name: `Item ${itemNumber}`,
      description: "Deskripsi item",
      price: "",
      price_display: "",
      price_amount: null,
      promo_price: "",
      promo_price_display: "",
      promo_price_amount: null,
      discount_label: null,
      image_url: null,
      is_available: true,
      sort_order: existingItems.length,
    };
    if (hasBadge) newItem.badge = null;
    if (sectionKey === "menu") { newItem.tags = []; newItem.delivery_platforms = []; }
    else {
      const existingFeatures = existingItems.find((it: any) => it.features && it.features.length > 0)?.features;
      const defaultFeatures = existingFeatures && existingFeatures.length > 0
        ? existingFeatures.map((_: any, i: number) => `Fitur ${i + 1}`)
        : [];
      newItem.capacity = null;
      newItem.features = defaultFeatures;
    }
    next[catIdx] = { ...next[catIdx], items: [...existingItems, newItem] };
    setNewItemId(newItem.id);
    updateCategories(next);
  };

  // Toast "Urungkan" hidup lebih lama dari render ini, jadi baca state terbaru lewat ref.
  const latestRef = useRef({ categories, updateCategories });
  useEffect(() => {
    latestRef.current = { categories, updateCategories };
  });

  const removeItem = (catIdx: number, itemIdx: number) => {
    const next = [...categories];
    const catId = next[catIdx].id;
    const removed = next[catIdx].items[itemIdx];
    pushToast(locale === "en" ? `"${removed.name || itemLabel}" deleted` : `"${removed.name || itemLabel}" dihapus`, "info", {
      actionLabel: locale === "en" ? "Undo" : "Urungkan",
      durationMs: 8000,
      onAction: () => {
        const { categories: current, updateCategories: apply } = latestRef.current;
        const target = catId ? current.findIndex((c: any) => c.id === catId) : catIdx;
        if (!current[target]) return;
        const items = [...(current[target].items ?? [])];
        items.splice(itemIdx, 0, removed);
        apply(current.map((c: any, i: number) => (i === target ? { ...c, items } : c)));
      },
    });
    next[catIdx] = { ...next[catIdx], items: next[catIdx].items.filter((_: any, i: number) => i !== itemIdx) };
    updateCategories(next);
  };

  const updateItem = (catIdx: number, itemIdx: number, field: string, value: any) => {
    const next = [...categories];
    const items = [...(next[catIdx].items ?? [])];
    items[itemIdx] = { ...items[itemIdx], [field]: value };
    next[catIdx] = { ...next[catIdx], items };
    updateCategories(next);
  };

  const updateItemMulti = (catIdx: number, itemIdx: number, patch: Record<string, any>) => {
    const next = [...categories];
    const items = [...(next[catIdx].items ?? [])];
    items[itemIdx] = { ...items[itemIdx], ...patch };
    next[catIdx] = { ...next[catIdx], items };
    updateCategories(next);
  };

  const renderFieldActions = (key: string) => {
    const fieldPath = `${sectionKey}.${key}`;
    const stack = fieldUndoStacks?.[fieldPath] || [];
    if (stack.length === 0) return null;
    return (
      <button
        type="button"
        onClick={() => undoField?.(sectionKey, key)}
        className="flex-shrink-0 flex items-center justify-center w-5 h-5 rounded bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer focus:outline-none"
        title={`Undo (${stack.length} steps)`}
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    );
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  /** Drag end for items inside a category */
  const handleItemDragEnd = useCallback((catIdx: number, event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const next = reorderItems(categories, catIdx, String(active.id), String(over.id));
    if (!next) return;
    updateCategories(next);
  }, [categories, updateCategories]);

  /** Drag end for categories */
  const handleCatDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const r = reorderCategories(categories, String(active.id), String(over.id));
    if (!r) return;
    updateCategories(r.next);
    setExpandedCat((prev) => {
      if (prev === null) return null;
      if (prev === r.oldIdx) return r.newIdx;
      if (r.oldIdx < r.newIdx && prev > r.oldIdx && prev <= r.newIdx) return prev - 1;
      if (r.oldIdx > r.newIdx && prev >= r.newIdx && prev < r.oldIdx) return prev + 1;
      return prev;
    });
  }, [categories, updateCategories]);

  return (
    <div className={isPageMode ? "space-y-6" : "space-y-4"}>
      {/* Section Settings Card */}
      <div className={`rounded-3xl border border-border/80 bg-card ${isPageMode ? "p-5 sm:p-6 shadow-sm" : "p-4 space-y-3 shadow-2xs"}`}>
        <div className={`flex items-center justify-between gap-3 ${isPageMode ? "pb-4 border-b border-border/60 mb-5" : "pb-2.5 border-b border-border/50"}`}>
          <div className="flex items-center gap-2.5">
            {isPageMode && (
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
            )}
            <div>
              <span className={`font-bold text-foreground ${isPageMode ? "text-sm block" : "text-[11px] uppercase tracking-wider"}`}>
                {t("dashboard.sitesKatalog.labelSectionTitle", "Pengaturan Bagian")}
              </span>
              {isPageMode && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("dashboard.sitesKatalog.sectionSettingsSubtitle", "Atur judul, subjudul, dan teks pengantar katalog di website")}
                </p>
              )}
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold text-primary shrink-0 whitespace-nowrap">
            {sectionKey === "menu" ? t("dashboard.sitesKatalog.chipMenu", "Menu") : t("dashboard.sitesKatalog.chipCatalog", "Katalog")} · {t("dashboard.sitesKatalog.chipCategoryCount", `${categories.length} kategori`, { count: String(categories.length) })}
          </div>
        </div>

        <div className={isPageMode ? "grid gap-4 sm:grid-cols-2" : "space-y-3"}>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={MCF_INPUT_LABEL}>{t("dashboard.sitesKatalog.labelSectionTitle", "Judul Section")}</label>
              {renderFieldActions("title")}
            </div>
            <input
              type="text"
              value={data?.title ?? ""}
              onChange={(e) => updateField(sectionKey, "title", e.target.value)}
              placeholder={t("dashboard.sitesKatalog.phSectionTitle", undefined, { sectionTitle })}
              className={MCF_INPUT_BASE}
            />
          </div>

          <div className={isPageMode ? "space-y-1" : "space-y-3"}>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className={MCF_INPUT_LABEL}>
                  {t("dashboard.sitesKatalog.labelEyebrow", "Eyebrow")} <span className="text-muted-foreground/60 font-normal normal-case">({t("dashboard.sitesKatalog.optional", "opsional")})</span>
                </label>
                {renderFieldActions("eyebrow")}
              </div>
              <input
                type="text"
                value={data?.eyebrow ?? ""}
                onChange={(e) => updateField(sectionKey, "eyebrow", e.target.value)}
                placeholder={t("dashboard.sitesKatalog.phSectionEyebrow", undefined, { sectionTitle })}
                className={MCF_INPUT_BASE}
              />
            </div>

            {!isPageMode && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className={MCF_INPUT_LABEL}>
                    {t("dashboard.sitesKatalog.labelSubtitle", "Subtitle")} <span className="text-muted-foreground/60 font-normal normal-case">({t("dashboard.sitesKatalog.optional", "opsional")})</span>
                  </label>
                  {renderFieldActions("subtitle")}
                </div>
                <input
                  type="text"
                  value={data?.subtitle ?? ""}
                  onChange={(e) => updateField(sectionKey, "subtitle", e.target.value)}
                  placeholder={t("dashboard.sitesKatalog.phSectionSubtitle")}
                  className={MCF_INPUT_BASE}
                />
              </div>
            )}
          </div>

          {isPageMode && (
            <div className="space-y-1 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className={MCF_INPUT_LABEL}>
                  {t("dashboard.sitesKatalog.labelSubtitle", "Subtitle")} <span className="text-muted-foreground/60 font-normal normal-case">({t("dashboard.sitesKatalog.optional", "opsional")})</span>
                </label>
                {renderFieldActions("subtitle")}
              </div>
              <input
                type="text"
                value={data?.subtitle ?? ""}
                onChange={(e) => updateField(sectionKey, "subtitle", e.target.value)}
                placeholder={t("dashboard.sitesKatalog.phSectionSubtitle")}
                className={MCF_INPUT_BASE}
              />
            </div>
          )}
        </div>
      </div>

      {/* Empty state */}
      {categories.length === 0 && (
        <div className={`rounded-3xl border border-dashed border-primary/30 bg-primary/5 text-center space-y-3 ${isPageMode ? "p-12" : "p-6"}`}>
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-foreground">{t("dashboard.sitesKatalog.noCategoriesTitle", "Belum ada kategori produk")}</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            {t("dashboard.sitesKatalog.noCategoriesDesc", `Tambahkan kategori agar ${itemLabel} bisa ditampilkan lebih rapi di website.`, { itemLabel })}
          </p>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" /> {t("dashboard.sitesKatalog.addCategory", "Tambah Kategori")}
          </button>
        </div>
      )}

      {/* Categories — DnD sortable */}
      {isPageMode && categories.length > 0 && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setMatches(searchCatalog(categories, e.target.value));
              }}
              placeholder={locale === "en" ? "Search products, SKU, or category" : "Cari produk, SKU, atau kategori"}
              aria-label={locale === "en" ? "Search products" : "Cari produk"}
              className="w-full rounded-2xl border border-border/80 bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-primary/60"
            />
          </div>
          {matches && (
            <p role="status" className="px-1 text-xs text-muted-foreground">
              {matches.cats.size === 0
                ? locale === "en" ? "No products found." : "Produk tidak ditemukan."
                : locale === "en" ? `${matches.items.size} found` : `${matches.items.size} produk ditemukan`}
            </p>
          )}
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleCatDragEnd}>
        <SortableContext items={categories.map((c: any, i: number) => ensureCatId(c, i).id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-4">
            {categories.map((cat: any, catIdx: number) => {
              const enrichedCat = ensureCatId(cat, catIdx);
              const catId = enrichedCat.id;
              const itemCount = cat.items?.length ?? 0;
              return (
                <SortableCategoryRow
                  key={catId}
                  catId={catId}
                  cat={enrichedCat}
                  catIdx={catIdx}
                  itemCount={itemCount}
                  expandedCat={expandedCat}
                  setExpandedCat={setExpandedCat}
                  removeCategory={removeCategory}
                  updateCategoryName={updateCategoryName}
                  items={enrichedCat.items ?? []}
                  itemLabel={itemLabel}
                  sectionKey={sectionKey}
                  hasPrice={hasPrice}
                  hasBadge={hasBadge}
                  updateItem={updateItem}
                  updateItemMulti={updateItemMulti}
                  removeItem={removeItem}
                  addItem={addItem}
                  updateField={updateField}
                  onAiDescription={onAiDescription}
                  aiLoadingDesc={aiLoadingDesc}
                  isPremium={isPremium}
                  onUpgradeRequired={onUpgradeRequired}
                  activeEmojiPicker={activeEmojiPicker}
                  setActiveEmojiPicker={setActiveEmojiPicker}
                  sensors={sensors}
                  handleItemDragEnd={handleItemDragEnd}
                  mode={mode}
                  newItemId={newItemId}
                  matches={matches}
                />
              );
            })}
          </div>
        </SortableContext>
      </DndContext>

      <button
        type="button"
        onClick={addCategory}
        className={`w-full border rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all ${
          isPageMode
            ? "py-3.5 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold shadow-2xs"
            : "py-2.5 border-border/80 text-muted-foreground hover:bg-muted hover:text-foreground text-[12px] shadow-2xs"
        }`}
      >
        <Plus className="w-4 h-4" /> {t("dashboard.sitesKatalog.addCategory", "Tambah Kategori")}
      </button>
    </div>
  );
}

// ─── SortableCategoryRow ────────────────────────────────────────────────────────────

function SortableCategoryRow({
  catId, cat, catIdx, itemCount, expandedCat, setExpandedCat,
  removeCategory, updateCategoryName,
  items, itemLabel, sectionKey, hasPrice, hasBadge,
  updateItem, updateItemMulti, removeItem, addItem, updateField,
  onAiDescription, aiLoadingDesc, isPremium, onUpgradeRequired,
  activeEmojiPicker, setActiveEmojiPicker,
  sensors, handleItemDragEnd, mode, newItemId, matches,
}: any) {
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: catId, disabled: Boolean(matches) });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  const isPageMode = mode === "page";
  const isOpen = matches ? matches.cats.has(catIdx) : expandedCat === catIdx;

  return (
    <div ref={setNodeRef} style={style} className={`overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xs ${matches && !matches.cats.has(catIdx) ? "hidden" : ""}`}>
      {/* Category header */}
      <div className={`flex items-center gap-2.5 px-4 py-3 bg-muted/20 border-b border-border/60 ${isOpen ? "bg-muted/30" : ""}`}>
        <button
          type="button"
          className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground p-1 transition-colors rounded-lg hover:bg-muted"
          aria-label={isEN ? "Drag category" : "Geser kategori"}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={cat.name ?? ""}
          onChange={(e) => updateCategoryName(catIdx, e.target.value)}
          placeholder={t("dashboard.sitesKatalog.categoryNamePlaceholder", "Nama kategori")}
          className="min-w-0 flex-1 bg-transparent text-sm font-bold text-foreground outline-none placeholder:text-muted-foreground/60"
        />
        <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full border border-border/50 shrink-0">
          {itemCount} {itemLabel}
        </span>
        <button
          type="button"
          onClick={() => setExpandedCat(isOpen ? null : catIdx)}
          disabled={Boolean(matches)}
          className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted cursor-pointer transition-colors"
          aria-label={isOpen ? "Tutup kategori" : "Buka kategori"}
        >
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => removeCategory(catIdx)}
          className="text-red-500/60 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-500/10 cursor-pointer transition-colors"
          aria-label={isEN ? "Delete category" : "Hapus kategori"}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {isOpen && (
        <div className={`space-y-4 ${isPageMode ? "p-5" : "p-3.5"}`}>
          {items.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border/80 bg-muted/20 p-5 text-center text-xs text-muted-foreground">
              {t("dashboard.sitesKatalog.emptyItemsDesc", undefined, { itemLabel })}
            </div>
          )}

          {/* Items — DnD sortable */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(ev) => handleItemDragEnd(catIdx, ev)}>
            <SortableContext items={items.map((i: any) => i.id ?? i.name)} strategy={verticalListSortingStrategy}>
              <div className="space-y-4">
                {items.map((item: any, itemIdx: number) => (
                  <SortableItemRow
                    key={item.id ?? itemIdx}
                    searching={Boolean(matches)}
                    hidden={matches ? !matches.items.has(itemKey(item, catIdx, itemIdx)) : false}
                    item={item}
                    itemIdx={itemIdx}
                    catIdx={catIdx}
                    itemLabel={itemLabel}
                    sectionKey={sectionKey}
                    hasPrice={hasPrice}
                    hasBadge={hasBadge}
                    updateItem={updateItem}
                    updateItemMulti={updateItemMulti}
                    removeItem={removeItem}
                    updateField={updateField}
                    onAiDescription={onAiDescription}
                    aiLoadingDesc={aiLoadingDesc}
                    isPremium={isPremium}
                    onUpgradeRequired={onUpgradeRequired}
                    catName={cat.name}
                    activeEmojiPicker={activeEmojiPicker}
                    setActiveEmojiPicker={setActiveEmojiPicker}
                    mode={mode}
                    defaultOpen={item.id === newItemId}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {!matches && <button
            type="button"
            onClick={() => addItem(catIdx)}
            className="w-full text-xs font-bold py-3 border border-dashed border-primary/30 rounded-2xl text-primary bg-primary/5 hover:bg-primary/10 hover:border-primary/50 flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs"
          >
            <Plus className="w-4 h-4" /> {t("dashboard.sitesKatalog.addItem", undefined, { itemLabel })}
          </button>}
        </div>
      )}
    </div>
  );
}

// ─── SortableItemRow ───────────────────────────────────────────────────────────────

function SortableItemRow({
  item, itemIdx, catIdx, itemLabel, sectionKey, hasPrice, hasBadge,
  updateItem, updateItemMulti, removeItem, onAiDescription, aiLoadingDesc, isPremium,
  onUpgradeRequired, catName, activeEmojiPicker, setActiveEmojiPicker, mode, updateField, defaultOpen, searching, hidden,
}: any) {
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const itemSortId = item.id ?? item.name ?? String(itemIdx);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: itemSortId, disabled: Boolean(searching) });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const isAvailable = item.is_available !== false;
  const stockCtx = useStock();
  // Stock is keyed by item id, so only items with a durable id (server-assigned,
  // alphanumeric) can have it. Positional ids like "item-3" would shift on reorder.
  const hasStableId = typeof item.id === "string" && /^[A-Za-z0-9]{6,32}$/.test(item.id);
  const trackedQty: number | undefined = stockCtx && hasStableId ? stockCtx.stock[item.id] : undefined;
  const [stockInput, setStockInput] = useState<string>(trackedQty === undefined ? "" : String(trackedQty));
  useEffect(() => {
    setStockInput(trackedQty === undefined ? "" : String(trackedQty));
  }, [trackedQty]);
  const commitStock = () => {
    if (!stockCtx || !hasStableId) return;
    const raw = stockInput.trim();
    if (raw === "") {
      if (trackedQty !== undefined) void stockCtx.setItemStock(item.id, null);
      return;
    }
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) {
      setStockInput(trackedQty === undefined ? "" : String(trackedQty));
      return;
    }
    if (n !== trackedQty) void stockCtx.setItemStock(item.id, n);
  };
  const tags: string[] = item.tags ?? [];
  const deliveryPlatforms: { name: string; url: string }[] = item.delivery_platforms ?? [];
  const isPageMode = mode === "page";
  const [isOpen, setIsOpen] = useState<boolean>(Boolean(defaultOpen));
  const [showAdvanced, setShowAdvanced] = useState<boolean>(isPageMode);
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <div ref={setNodeRef} style={style} className={`rounded-3xl border border-border/80 bg-muted/15 shadow-2xs overflow-hidden ${hidden ? "hidden" : ""}`}>
      {/* Item header */}
      <div className={`flex items-center justify-between gap-2 px-4 sm:px-5 py-3 ${isOpen ? "border-b border-border/50" : ""}`}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted shrink-0"
            aria-label={isEN ? "Drag item" : "Geser item"}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            aria-expanded={isOpen}
            title={t("dashboard.sitesKatalog.toggleItemDetail", "Buka/tutup detail item")}
          >
            <span className="text-xs sm:text-sm font-bold text-foreground truncate">
              {item.name ? item.name : `${itemLabel} #${itemIdx + 1}`}
            </span>
          </button>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Stock quantity: empty = unlimited. Only shown on the katalog page. */}
          {stockCtx && hasStableId && (
            <label className="flex items-center gap-1 text-[10px] sm:text-xs font-bold text-muted-foreground" title={isEN ? "Stock (empty = unlimited)" : "Stok (kosong = tanpa batas)"}>
              <span>{isEN ? "Stock" : "Stok"}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={1000000}
                value={stockInput}
                placeholder="∞"
                onChange={(e) => setStockInput(e.target.value)}
                onBlur={commitStock}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
                className={`w-16 rounded-lg border bg-background px-2 py-1 text-xs ${trackedQty === 0 ? "border-red-500/50 text-red-500" : "border-border"}`}
              />
            </label>
          )}
          {/* is_available toggle */}
          <button
            type="button"
            onClick={() => updateItem(catIdx, itemIdx, "is_available", !isAvailable)}
            className={`flex items-center gap-1 text-[10px] sm:text-xs font-bold tracking-wide px-3 py-1 rounded-full border transition-all cursor-pointer ${
              isAvailable
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                : "border-red-500/40 bg-red-500/10 text-red-500 hover:bg-red-500/20"
            }`}
            title={isAvailable ? t("dashboard.sitesKatalog.markOutOfStock", "Tandai Habis") : t("dashboard.sitesKatalog.markAvailable", "Tandai Tersedia")}
          >
            {isAvailable ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t("dashboard.sitesKatalog.available", "Tersedia")}</span>
              </>
            ) : (
              <>
                <X className="w-3.5 h-3.5" />
                <span>{t("dashboard.sitesKatalog.outOfStock", "Habis")}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="text-muted-foreground hover:text-primary p-1.5 rounded-lg hover:bg-primary/10 cursor-pointer transition-colors"
            aria-label={t("dashboard.sitesKatalog.previewItem", "Pratinjau")}
            title={t("dashboard.sitesKatalog.previewItem", "Pratinjau")}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted cursor-pointer transition-colors"
            aria-label={isOpen ? "Tutup item" : "Buka item"}
          >
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => removeItem(catIdx, itemIdx)}
            className="text-red-500/60 hover:text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors cursor-pointer"
            aria-label={`Hapus ${itemLabel}`}
            title={t("dashboard.sitesKatalog.deleteItem", "Hapus Item")}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Item Body: In Page Mode we use Side-by-Side (Photo on Left, Details on Right), in Sidebar Mode we use vertical stack */}
      {isOpen && (
      <div className={`${isPageMode ? "grid gap-5 lg:grid-cols-[220px_1fr]" : "space-y-4"} p-4 sm:p-5`}>
        <ItemPhotoGalleryEditor
          imageUrl={item.image_url ?? ""}
          imageUrls={item.image_urls ?? []}
          onUpdatePrimary={(url) => updateItem(catIdx, itemIdx, "image_url", url || null)}
          onUpdateGallery={(urls) => updateItem(catIdx, itemIdx, "image_urls", urls.length > 0 ? urls : null)}
          mode={mode}
        />

        <div className="space-y-4 min-w-0">
          {/* Name & Price */}
          <div className={isPageMode && hasPrice ? "grid gap-3 sm:grid-cols-[2fr_1.4fr_1.1fr]" : "space-y-3"}>
            <div className="space-y-1">
              <label className={MCF_INPUT_LABEL}>
                {t("dashboard.sitesKatalog.itemName", undefined, { itemLabel })}
              </label>
              <input
                type="text"
                value={item.name ?? ""}
                onChange={(e) => updateItem(catIdx, itemIdx, "name", e.target.value)}
                placeholder={sectionKey === "menu" ? t("dashboard.sitesKatalog.itemNameExampleMenu") : t("dashboard.sitesKatalog.itemNameExampleService")}
                className={MCF_INPUT_BASE}
              />
            </div>

            {hasPrice && (
              <div className={isPageMode ? "contents" : "space-y-3"}>
                <div className="space-y-1">
                  <label className={MCF_INPUT_LABEL}>
                    {t("dashboard.sitesKatalog.priceDisplay", "Harga Tampil")} <span className="font-normal normal-case text-muted-foreground/60">({t("dashboard.sitesKatalog.display", "tampilan")})</span>
                  </label>
                  <input
                    type="text"
                    value={item.price_display ?? item.price ?? ""}
                    onChange={(e) =>
                      updateItemMulti(catIdx, itemIdx, {
                        price_display: e.target.value,
                        price: e.target.value,
                        price_amount: amountFromDisplay(e.target.value, item.price_amount),
                      })
                    }
                    placeholder={t("dashboard.sitesKatalog.priceDisplayPlaceholder", "cth. Rp 25.000")}
                    className={MCF_INPUT_BASE}
                  />
                </div>
                <div className="space-y-1">
                  <label className={MCF_INPUT_LABEL}>
                    {t("dashboard.sitesKatalog.priceAmount", "Nominal")}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={item.price_amount ?? ""}
                    onChange={(e) => {
                      const amount = e.target.value === "" ? null : Number(e.target.value);
                      const display = displayFromAmount(String(item.price_display ?? item.price ?? ""), item.price_amount, amount);
                      updateItemMulti(catIdx, itemIdx, { price_amount: amount, price_display: display, price: display });
                    }}
                    placeholder={t("dashboard.sitesKatalog.priceAmountPlaceholder", "cth. 25000")}
                    className={`${MCF_INPUT_BASE} [appearance:textfield]`}
                  />
                </div>
              </div>
            )}

            {hasPrice &&
              (priceMismatch(String(item.price_display ?? item.price ?? ""), item.price_amount) ||
                priceMismatch(String(item.promo_price_display ?? item.promo_price ?? ""), item.promo_price_amount)) && (
                <p role="alert" className="text-xs font-semibold text-amber-600 sm:col-span-full">
                  {isEN
                    ? "The displayed price differs from the amount. Orders are charged using the amount."
                    : "Harga tampil berbeda dengan nominal. Pesanan ditagih sesuai nominal."}
                </p>
              )}

            {showAdvanced && hasPrice && (
              <div className="space-y-1 sm:col-span-full">
                <label className={MCF_INPUT_LABEL}>{isEN ? "Weight (grams), for shipping" : "Berat (gram), untuk ongkir"}</label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={item.weight_grams ?? ""}
                  onChange={(e) => updateItem(catIdx, itemIdx, "weight_grams", e.target.value === "" ? null : Number(e.target.value))}
                  placeholder={isEN ? "e.g. 500" : "cth. 500"}
                  className={`${MCF_INPUT_BASE} [appearance:textfield] sm:max-w-[220px]`}
                />
              </div>
            )}
            {showAdvanced && hasPrice && (
              <div className="space-y-1.5 rounded-xl border border-dashed p-3 sm:col-span-full">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold flex items-center gap-1.5">
                    <span>{t("dashboard.sitesKatalog.promoPrice", "Harga Promo")}</span>
                  </label>
                  {item.promo_price_amount != null && item.promo_price_amount > 0 && (
                    <button
                      type="button"
                      onClick={() => updateItemMulti(catIdx, itemIdx, { promo_price_display: null, promo_price_amount: null, discount_label: null })}
                      className="text-[10px] font-semibold text-red-500 hover:underline cursor-pointer"
                    >
                      {t("dashboard.sitesKatalog.clearPromo", "Hapus Promo")}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
                  <div className="space-y-1">
                    <label className={MCF_INPUT_LABEL}>
                      {t("dashboard.sitesKatalog.promoPriceDisplay", "Harga Promo Tampil")}
                    </label>
                    <input
                      type="text"
                      value={item.promo_price_display ?? item.promo_price ?? ""}
                      onChange={(e) => updateItemMulti(catIdx, itemIdx, {
                        promo_price_display: e.target.value,
                        promo_price: e.target.value,
                        promo_price_amount: amountFromDisplay(e.target.value, item.promo_price_amount),
                      })}
                      placeholder={t("dashboard.sitesKatalog.promoPriceDisplayPlaceholder", "cth. Rp 19.000")}
                      className={MCF_INPUT_BASE}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className={MCF_INPUT_LABEL}>
                      {t("dashboard.sitesKatalog.promoPriceAmount", "Nominal Promo")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.promo_price_amount ?? ""}
                      onChange={(e) => {
                        const amount = e.target.value === "" ? null : Number(e.target.value);
                        const display = displayFromAmount(String(item.promo_price_display ?? item.promo_price ?? ""), item.promo_price_amount, amount);
                        updateItemMulti(catIdx, itemIdx, { promo_price_amount: amount, promo_price_display: display, promo_price: display });
                      }}
                      placeholder={t("dashboard.sitesKatalog.promoPriceAmountPlaceholder", "cth. 19000")}
                      className={`${MCF_INPUT_BASE} [appearance:textfield]`}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className={MCF_INPUT_LABEL}>
                      {t("dashboard.sitesKatalog.discountLabel", "Label Diskon")}
                    </label>
                    <input
                      type="text"
                      value={item.discount_label ?? ""}
                      onChange={(e) => updateItem(catIdx, itemIdx, "discount_label", e.target.value || null)}
                      placeholder={t("dashboard.sitesKatalog.discountLabelPlaceholder", "cth. Diskon 20%")}
                      className={MCF_INPUT_BASE}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-border/80 text-[11px] font-bold text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted/40 transition-colors cursor-pointer"
            aria-expanded={showAdvanced}
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t("dashboard.sitesKatalog.advancedSettings", "Pengaturan lanjutan")}
            </span>
            {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Badge & Capacity Row */}
          {showAdvanced && (hasBadge || (sectionKey === "catalog")) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {hasBadge && (
                <div className="space-y-1">
                  <label className={MCF_INPUT_LABEL}>
                    {t("dashboard.sitesKatalog.labelBadge", "Badge / Label")}
                  </label>
                  <input
                    type="text"
                    value={normStr(item.badge)}
                    onChange={(e) => updateItem(catIdx, itemIdx, "badge", normStr(e.target.value) || null)}
                    placeholder={t("dashboard.sitesKatalog.badgePlaceholder", "cth. Terlaris, Best Seller, Baru")}
                    className={MCF_INPUT_BASE}
                  />
                </div>
              )}

              {sectionKey === "catalog" && (
                <div className="space-y-1">
                  <label className={MCF_INPUT_LABEL}>
                    {t("dashboard.sitesKatalog.labelCapacity", "Kapasitas / Satuan")} <span className="font-normal normal-case text-muted-foreground/60">({t("dashboard.sitesKatalog.capacityHelp", "opsional — jml tamu / unit")})</span>
                  </label>
                  <input
                    type="text"
                    value={item.capacity ?? ""}
                    onChange={(e) => updateItem(catIdx, itemIdx, "capacity", e.target.value || null)}
                    placeholder={t("dashboard.sitesKatalog.capacityPlaceholder", "cth. 2 orang, 4 pax, 1 set")}
                    className={MCF_INPUT_BASE}
                  />
                </div>
              )}
            </div>
          )}

          {/* Features (catalog only) */}
          {showAdvanced && sectionKey === "catalog" && (
            <div className="space-y-1.5">
              <label className={MCF_INPUT_LABEL}>
                {t("dashboard.sitesKatalog.labelFeatures", "Fasilitas & Keunggulan")}
              </label>
              <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2 rounded-xl bg-muted/20 border border-border/60">
                {(item.features ?? []).map((f: string, fi: number) => (
                  <span key={fi} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary/15 text-primary border border-primary/25">
                    {f}
                    <button
                      type="button"
                      onClick={() => {
                        const next = (item.features ?? []).filter((_: string, i: number) => i !== fi);
                        updateItem(catIdx, itemIdx, "features", next);
                      }}
                      className="hover:opacity-70 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder={t("dashboard.sitesKatalog.featuresPlaceholder", "Ketik fasilitas lalu Enter (cth: WiFi, AC, Breakfast)")}
                  className="bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 outline-none flex-1 min-w-[180px] py-1"
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === ",") && e.currentTarget.value.trim()) {
                      e.preventDefault();
                      const val = e.currentTarget.value.trim().replace(/,$/, "");
                      if (val) {
                        const next = [...(item.features ?? []), val];
                        updateItem(catIdx, itemIdx, "features", next);
                      }
                      e.currentTarget.value = "";
                    }
                  }}
                />
              </div>
            </div>
          )}

          {/* Tags (menu only) */}
          {showAdvanced && sectionKey === "menu" && (
            <div className="space-y-1.5">
              <label className={MCF_INPUT_LABEL}>
                {t("dashboard.sitesKatalog.labelTagsMenu", "Tags Menu")} <span className="font-normal normal-case text-muted-foreground/60">({t("dashboard.sitesKatalog.tagsMenuHint", "misal: Pedas, Vegetarian, Signature")})</span>
              </label>
              <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2 rounded-xl bg-muted/20 border border-border/60">
                {tags.map((tag: string, ti: number) => (
                  <span key={ti} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary/15 text-primary border border-primary/25">
                    {tag}
                    <button
                      type="button"
                      onClick={() => {
                        const next = tags.filter((_: string, i: number) => i !== ti);
                        updateItem(catIdx, itemIdx, "tags", next);
                      }}
                      className="hover:opacity-70 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder={t("dashboard.sitesKatalog.tagsPlaceholder", "Ketik tag lalu Enter (cth: Pedas, Best Seller)")}
                  className="bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 outline-none flex-1 min-w-[180px] py-1"
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === ",") && e.currentTarget.value.trim()) {
                      e.preventDefault();
                      const newTag = e.currentTarget.value.trim().replace(/,$/, "");
                      if (newTag && !tags.includes(newTag)) {
                        updateItem(catIdx, itemIdx, "tags", [...tags, newTag]);
                      }
                      e.currentTarget.value = "";
                    }
                  }}
                />
              </div>
            </div>
          )}

          {/* Delivery Platforms (menu only) */}
          {showAdvanced && sectionKey === "menu" && (
            <div className="space-y-1.5">
              <label className={MCF_INPUT_LABEL}>
                {t("dashboard.sitesKatalog.deliveryPlatforms", "Platform Delivery")} <span className="font-normal normal-case text-muted-foreground/60">(GrabFood, GoFood, dll.)</span>
              </label>
              <div className="space-y-1.5">
                {deliveryPlatforms.map((dp: { name: string; url: string }, di: number) => (
                  <div key={di} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={dp.name}
                      onChange={(e) => {
                        const next = [...deliveryPlatforms];
                        next[di] = { ...next[di], name: e.target.value };
                        updateItem(catIdx, itemIdx, "delivery_platforms", next);
                      }}
                      placeholder={t("dashboard.sitesKatalog.platformNamePlaceholder", "Nama (cth. GrabFood)")}
                      className={`${MCF_INPUT_BASE} flex-1 text-xs`}
                    />
                    <input
                      type="url"
                      value={dp.url}
                      onChange={(e) => {
                        const next = [...deliveryPlatforms];
                        next[di] = { ...next[di], url: e.target.value };
                        updateItem(catIdx, itemIdx, "delivery_platforms", next);
                      }}
                      placeholder="https://grab.com/..."
                      className={`${MCF_INPUT_BASE} flex-1 text-xs`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = deliveryPlatforms.filter((_: any, i: number) => i !== di);
                        updateItem(catIdx, itemIdx, "delivery_platforms", next);
                      }}
                      className="text-red-500/60 hover:text-red-500 cursor-pointer p-1 rounded hover:bg-red-500/10 transition-colors"
                      aria-label={isEN ? "Delete platform" : "Hapus platform"}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => updateItem(catIdx, itemIdx, "delivery_platforms", [...deliveryPlatforms, { name: "", url: "" }])}
                className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer transition-colors pt-0.5"
              >
                <LinkIcon className="w-3 h-3" /> {t("dashboard.sitesKatalog.addDeliveryPlatform", "Tambah Platform Delivery")}
              </button>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <label className={MCF_INPUT_LABEL}>{t("dashboard.sitesKatalog.description", "Deskripsi")}</label>

            {/* Toolbar */}
            <div className="flex items-center gap-1.5 bg-muted/40 border border-border/80 border-b-0 rounded-t-xl px-2.5 py-1.5 text-xs flex-wrap">
              <button
                type="button"
                onClick={() => { const cur = item.description ?? ""; updateItem(catIdx, itemIdx, "description", cur + (cur ? "\n• " : "• ")); }}
                className="px-2 py-1 rounded-lg bg-card hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-semibold cursor-pointer border border-border/70 transition-colors shadow-2xs flex items-center gap-1"
                title={isEN ? "Add bulleted list" : "Tambah List Bulat"}
              >
                <span>•</span> List
              </button>
              <button
                type="button"
                onClick={() => { const cur = item.description ?? ""; updateItem(catIdx, itemIdx, "description", cur + (cur ? "\n1. " : "1. ")); }}
                className="px-2 py-1 rounded-lg bg-card hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-semibold cursor-pointer border border-border/70 transition-colors shadow-2xs flex items-center gap-1"
                title={isEN ? "Add numbered list" : "Tambah List Angka"}
              >
                1. List
              </button>
              <div className="w-px h-3.5 bg-border mx-0.5" />

              {/* Emoji picker */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setActiveEmojiPicker(activeEmojiPicker?.catIdx === catIdx && activeEmojiPicker?.itemIdx === itemIdx ? null : { catIdx, itemIdx })}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors shadow-2xs flex items-center gap-1 ${
                    activeEmojiPicker?.catIdx === catIdx && activeEmojiPicker?.itemIdx === itemIdx
                      ? "bg-primary/20 text-primary border-primary/40"
                      : "bg-card hover:bg-muted border-border/70 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  😀 Emoji & Simbol
                </button>
                {activeEmojiPicker?.catIdx === catIdx && activeEmojiPicker?.itemIdx === itemIdx && (
                  <div className="absolute left-0 bottom-full mb-1.5 z-[100] w-64 rounded-2xl border border-border bg-card p-3 shadow-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-border/50 pb-1.5 select-none">
                      <span className="text-[10.5px] font-bold text-foreground uppercase tracking-wide">Pilih Emoji & Simbol</span>
                      <button type="button" onClick={() => setActiveEmojiPicker(null)} className="text-muted-foreground hover:text-foreground text-[11px] font-bold cursor-pointer">Tutup</button>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-3 pr-1 text-left custom-scrollbar">
                      {EMOJI_GROUPS.map((group) => (
                        <div key={group.name} className="space-y-1">
                          <div className="text-[9.5px] font-bold text-muted-foreground select-none">
                            {t(group.name, group.fallbackName)}
                          </div>
                          <div className="grid grid-cols-7 gap-1">
                            {group.emojis.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  updateItem(catIdx, itemIdx, "description", (item.description ?? "") + emoji);
                                  setActiveEmojiPicker(null);
                                }}
                                className="text-base hover:scale-125 transition-transform cursor-pointer rounded p-1 hover:bg-muted/60 flex items-center justify-center"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <SidebarField
              section="catalog"
              fieldKey={`categories.${catIdx}.items.${itemIdx}.description`}
              multiline
              rows={3}
              value={item.description ?? ""}
              onChange={(val) => updateItem(catIdx, itemIdx, "description", val)}
              placeholder={t("dashboard.sitesKatalog.descriptionPlaceholder", undefined, { itemLabel })}
              inputClassName="!rounded-t-none !rounded-b-xl !px-3.5 !py-2.5 !bg-background !text-foreground"
            />
          </div>

          {/* Variant Groups */}
          {showAdvanced && (
          <VariantGroupEditor
            groups={item.variant_groups ?? []}
            onChange={(groups) => updateItem(catIdx, itemIdx, "variant_groups", groups.length ? groups : null)}
            mode={mode}
            stockItemId={hasStableId ? item.id : undefined}
          />
          )}
        </div>
      </div>
      )}
      <ProductQuickView
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        item={{
          id: item.id ?? `item-${itemIdx}`,
          name: item.name ?? "",
          price: item.price,
          price_amount: item.price_amount,
          price_display: item.price_display,
          promo_price_amount: item.promo_price_amount,
          promo_price_display: item.promo_price_display,
          discount_label: item.discount_label,
          description: item.description,
          category: catName,
          image_url: item.image_url,
          image_urls: item.image_urls,
          image_credit: item.image_credit,
          badge: item.badge,
          is_available: item.is_available,
          variant_groups: item.variant_groups,
          features: item.features,
          capacity: item.capacity,
          tags: item.tags,
          delivery_platforms: item.delivery_platforms,
        }}
        editSection={sectionKey}
        pathBase={`categories.${catIdx}.items.${itemIdx}`}
        onUpdateField={updateField}
        isEditorMode
        standaloneCart
        cartWaPhone=""
        cartBrandName={catName}
      />
    </div>
  );
}

// ─── VariantGroupEditor ─────────────────────────────────────────────────────────

export interface VGGroup {
  id: string;
  name: string;
  type: "single" | "multiple";
  required: boolean;
  min?: number | null;
  max?: number | null;
  options: VGOption[];
}
export interface VGOption {
  id: string;
  name: string;
  price_delta?: number | null;
  price_display?: string | null;
  /** When false, the option is sold out and cannot be selected by customers. */
  is_available?: boolean | null;
}

export function makeGroup(): VGGroup {
  return {
    id: nanoid(),
    name: "",
    type: "single",
    required: false,
    min: null,
    max: null,
    options: [{ id: nanoid(), name: "", price_delta: null, price_display: null, is_available: true }],
  };
}

/**
 * Stock input for one variant option. Empty = unlimited (not tracked); a number
 * limits that option on its own, in addition to the item's stock. Only rendered
 * on the seller catalog page, and only for items with a durable id.
 */
function OptionStockInput({ itemId, groupId, optionId }: { itemId: string; groupId: string; optionId: string }) {
  const stockCtx = useStock();
  const { t } = useI18n();
  const key = variantStockKey(itemId, groupId, optionId);
  const tracked: number | undefined = stockCtx ? stockCtx.stock[key] : undefined;
  const [value, setValue] = useState<string>(tracked === undefined ? "" : String(tracked));
  useEffect(() => {
    setValue(tracked === undefined ? "" : String(tracked));
  }, [tracked]);
  if (!stockCtx) return null;
  const commit = () => {
    const raw = value.trim();
    if (raw === "") {
      if (tracked !== undefined) void stockCtx.setItemStock(key, null);
      return;
    }
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) {
      setValue(tracked === undefined ? "" : String(tracked));
      return;
    }
    if (n !== tracked) void stockCtx.setItemStock(key, n);
  };
  return (
    <input
      type="number"
      min={0}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
      }}
      placeholder={t("dashboard.sitesKatalog.variantsOptionStockPlaceholder", "Stok")}
      title={t("dashboard.sitesKatalog.variantsOptionStockHint", "Stok opsi ini. Kosongkan jika tidak dibatasi.")}
      className={`${MCF_INPUT_BASE} py-2 w-20 shrink-0 text-xs`}
    />
  );
}

export function VariantGroupEditor({
  groups, onChange, mode = "sidebar", stockItemId,
}: {
  groups: VGGroup[];
  onChange: (groups: VGGroup[]) => void;
  mode?: "page" | "sidebar";
  /** Durable item id; enables per-option stock inputs. */
  stockItemId?: string;
}) {
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);

  function updateGroup(gid: string, patch: Partial<VGGroup>) {
    onChange(groups.map((g) => (g.id === gid ? { ...g, ...patch } : g)));
  }
  function removeGroup(gid: string) {
    onChange(groups.filter((g) => g.id !== gid));
  }
  function addOption(gid: string) {
    const g = groups.find((g) => g.id === gid);
    if (!g) return;
    updateGroup(gid, { options: [...g.options, { id: nanoid(), name: "", price_delta: null, price_display: null, is_available: true }] });
  }
  function updateOption(gid: string, oid: string, patch: Partial<VGOption>) {
    const g = groups.find((g) => g.id === gid);
    if (!g) return;
    updateGroup(gid, { options: g.options.map((o) => (o.id === oid ? { ...o, ...patch } : o)) });
  }
  function removeOption(gid: string, oid: string) {
    const g = groups.find((g) => g.id === gid);
    if (!g) return;
    updateGroup(gid, { options: g.options.filter((o) => o.id !== oid) });
  }

  return (
    <div className="mt-3 border-t border-border/50 pt-3 space-y-2.5">
      <div className="flex flex-col gap-2 min-w-0">
        <div className="min-w-0">
          <label className={MCF_INPUT_LABEL}>{t("dashboard.sitesKatalog.variantsTitle", "Varian & Opsi Tambahan")}</label>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {t("dashboard.sitesKatalog.variantsSubtitle", "Kustomisasi pilihan produk seperti Ukuran, Topping, atau Opsi Tambahan.")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => { const g = makeGroup(); onChange([...groups, g]); setExpandedGroup(g.id); }}
          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary/25 border border-primary/20 transition-all cursor-pointer shadow-2xs"
        >
          <Plus className="w-3.5 h-3.5" /> {t("dashboard.sitesKatalog.variantsAddGroup", "Tambah Grup Varian")}
        </button>
      </div>

      {groups.length === 0 && (
        <p className="text-xs text-muted-foreground/80 italic p-3 rounded-2xl bg-muted/20 border border-border/40">
          {t("dashboard.sitesKatalog.variantsNoGroups", "Belum ada varian atau opsi tambahan untuk produk ini.")}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {groups.map((group) => {
          const isOpen = expandedGroup === group.id;
          return (
            <div key={group.id} className="rounded-2xl border border-border/80 bg-muted/20 overflow-hidden shadow-2xs">
              {/* Group header */}
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none bg-muted/30 hover:bg-muted/50 transition-colors"
                onClick={() => setExpandedGroup(isOpen ? null : group.id)}
              >
                <Layers className="w-4 h-4 text-primary shrink-0" />
                <span className="flex-1 text-xs sm:text-sm font-bold text-foreground truncate">
                  {group.name || <span className="text-muted-foreground italic font-normal">{t("dashboard.sitesKatalog.variantsGroupNamePlaceholder", "Grup Varian Baru")}</span>}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md border border-border/50">
                    {group.type === "multiple" ? t("dashboard.sitesKatalog.variantsTypeMultiple", "Bisa Pilih Banyak") : t("dashboard.sitesKatalog.variantsTypeSingle", "Pilih 1")}
                  </span>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeGroup(group.id); }}
                    className="text-red-500/60 hover:text-red-500 p-1 rounded-lg hover:bg-red-500/10 cursor-pointer transition-colors"
                    aria-label={isEN ? "Delete group" : "Hapus grup"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="p-4 space-y-4 border-t border-border/60 bg-card">
                  {/* Group name + type + required */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className={MCF_INPUT_LABEL}>{t("dashboard.sitesKatalog.variantsGroupName", "Nama Grup Varian")}</label>
                      <input
                        type="text"
                        value={group.name}
                        onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                        placeholder={t("dashboard.sitesKatalog.variantsGroupNamePlaceholder", "cth. Ukuran Porsi, Topping Ekstra")}
                        className={MCF_INPUT_BASE}
                      />
                    </div>

                    <div className="flex items-center gap-4 pt-0 sm:pt-6 flex-wrap">
                      <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={group.type === "multiple"}
                          onChange={(e) => updateGroup(group.id, { type: e.target.checked ? "multiple" : "single" })}
                          className="w-4 h-4 accent-primary rounded cursor-pointer"
                        />
                        {t("dashboard.sitesKatalog.variantsTypeMultiple", "Pilih Banyak (Checkbox)")}
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={group.required}
                          onChange={(e) => updateGroup(group.id, { required: e.target.checked })}
                          className="w-4 h-4 accent-primary rounded cursor-pointer"
                        />
                        {t("dashboard.sitesKatalog.variantsRequired", "Wajib Dipilih")}
                      </label>
                    </div>

                    {group.type === "multiple" && (
                      <div className="flex items-center gap-3 flex-wrap">
                        <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                          {t("dashboard.sitesKatalog.variantsMin", "Min")}
                          <input
                            type="number"
                            min={0}
                            value={group.min ?? ""}
                            onChange={(e) => updateGroup(group.id, { min: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) })}
                            placeholder="0"
                            className={`${MCF_INPUT_BASE} py-1.5 w-20 text-xs`}
                          />
                        </label>
                        <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                          {t("dashboard.sitesKatalog.variantsMax", "Maks")}
                          <input
                            type="number"
                            min={0}
                            value={group.max ?? ""}
                            onChange={(e) => updateGroup(group.id, { max: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) })}
                            placeholder={t("dashboard.sitesKatalog.variantsMaxPlaceholder", "semua")}
                            className={`${MCF_INPUT_BASE} py-1.5 w-20 text-xs`}
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Options */}
                  <div className="space-y-2 pt-2 border-t border-border/50">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                      {t("dashboard.sitesKatalog.variantsOptionsTitle", "Daftar Pilihan / Opsi")}
                    </span>

                    <div className="space-y-2">
                      {group.options.map((opt) => (
                        <div key={opt.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={opt.name}
                            onChange={(e) => updateOption(group.id, opt.id, { name: e.target.value })}
                            placeholder={t("dashboard.sitesKatalog.variantsOptionNamePlaceholder", "cth. Regular, Large, Ekstra Keju")}
                            className={`${MCF_INPUT_BASE} py-2 flex-1 text-xs`}
                          />
                          <input
                            type="number"
                            value={opt.price_delta ?? ""}
                            onChange={(e) => {
                              const delta = e.target.value === "" ? null : Number(e.target.value);
                              const display = delta != null && delta !== 0 ? (delta > 0 ? `+${formatIdNumber(delta)}` : `${formatIdNumber(delta)}`) : null;
                              updateOption(group.id, opt.id, { price_delta: delta, price_display: display });
                            }}
                            placeholder="+Rp"
                            title={t("dashboard.sitesKatalog.variantsOptionDelta", "Tambahan Harga")}
                            className={`${MCF_INPUT_BASE} py-2 w-28 shrink-0 text-xs`}
                          />
                          {stockItemId && <OptionStockInput itemId={stockItemId} groupId={group.id} optionId={opt.id} />}
                          <button
                            type="button"
                            onClick={() => updateOption(group.id, opt.id, { is_available: opt.is_available === false })}
                            title={opt.is_available === false
                              ? t("dashboard.sitesKatalog.variantsOptionMarkAvailable", "Tandai tersedia")
                              : t("dashboard.sitesKatalog.variantsOptionMarkSoldOut", "Tandai habis")}
                            aria-label={opt.is_available === false
                              ? t("dashboard.sitesKatalog.variantsOptionMarkAvailable", "Tandai tersedia")
                              : t("dashboard.sitesKatalog.variantsOptionMarkSoldOut", "Tandai habis")}
                            className={`cursor-pointer p-1.5 rounded-lg transition-colors shrink-0 ${
                              opt.is_available === false
                                ? "text-red-500 hover:bg-red-500/10"
                                : "text-emerald-500/70 hover:text-emerald-500 hover:bg-emerald-500/10"
                            }`}
                          >
                            {opt.is_available === false ? <X className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeOption(group.id, opt.id)}
                            disabled={group.options.length <= 1}
                            className="text-red-500/60 hover:text-red-500 disabled:opacity-30 cursor-pointer p-1.5 rounded-lg hover:bg-red-500/10 transition-colors shrink-0"
                            aria-label={isEN ? "Delete option" : "Hapus opsi"}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => addOption(group.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer pt-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> {t("dashboard.sitesKatalog.variantsAddOption", "Tambah Pilihan")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ItemPhotoGalleryEditor ─────────────────────────────────────────────────────

export function ItemPhotoGalleryEditor({
  imageUrl,
  imageUrls = [],
  onUpdatePrimary,
  onUpdateGallery,
  mode = "sidebar",
}: {
  imageUrl: string;
  imageUrls?: string[];
  onUpdatePrimary: (url: string) => void;
  onUpdateGallery: (urls: string[]) => void;
  mode?: "page" | "sidebar";
}) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const safeUrls = imageUrls || [];
  const extraImages = safeUrls.filter((u) => u && u !== imageUrl);

  const handleUploadExtra = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadImageFile(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.8 });
      if (url) {
        if (!imageUrl) {
          onUpdatePrimary(url);
        } else {
          onUpdateGallery([...extraImages, url]);
        }
      }
    } catch (err: any) {
      pushToast(err.message || "Gagal mengunggah foto.", "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSetPrimary = (targetUrl: string) => {
    const nextExtra = [imageUrl, ...extraImages].filter((u) => u && u !== targetUrl);
    onUpdatePrimary(targetUrl);
    onUpdateGallery(nextExtra);
  };

  const handleRemoveExtra = (targetUrl: string) => {
    onUpdateGallery(extraImages.filter((u) => u !== targetUrl));
  };

  return (
    <div className="space-y-3">
      <FileUpload
        label={t("dashboard.sitesKatalog.photoPrimary", "Foto Utama")}
        value={imageUrl}
        onChange={onUpdatePrimary}
        placeholder="https://..."
        maxWidth={800}
        maxHeight={600}
        quality={0.8}
        previewSize={mode === "page" ? "xl" : "sm"}
      />

      {/* Multi-Photo Manager Accordion */}
      <div className="rounded-2xl border border-border/80 bg-muted/20 overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" />
            <span>{t("dashboard.sitesKatalog.photoGalleryCount", `Galeri Foto (${1 + extraImages.length})`, { count: String(1 + extraImages.length) })}</span>
          </div>
          {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </button>

        {isOpen && (
          <div className="p-3.5 border-t border-border/60 space-y-3 bg-card">
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {t("dashboard.sitesKatalog.photoGalleryHelp", "Unggah foto tambahan dari sudut berbeda atau variasi produk.")}
            </p>

            {/* Thumbnail grid */}
            <div className="flex flex-wrap gap-2.5">
              {/* Primary badge thumbnail */}
              {imageUrl && (
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-primary group shadow-xs">
                  <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                  <span className="absolute bottom-0 inset-x-0 bg-primary text-[9px] font-black text-primary-foreground text-center py-0.5 uppercase">
                    {t("dashboard.sitesKatalog.photoSetPrimary", "Utama")}
                  </span>
                </div>
              )}

              {/* Extra images */}
              {extraImages.map((url, idx) => (
                <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-border group shadow-xs">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 transition-opacity p-1">
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(url)}
                      className="text-[9px] font-bold text-white bg-primary px-1.5 py-0.5 rounded cursor-pointer hover:bg-primary/90"
                    >
                      {t("dashboard.sitesKatalog.photoSetPrimary", "Utama")}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveExtra(url)}
                      className="text-red-400 hover:text-red-300 p-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Add photo button */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleUploadExtra}
                accept="image/*"
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-16 h-16 rounded-xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-all cursor-pointer disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span className="text-[10px] font-bold">{t("dashboard.sitesKatalog.photoAdd", "Foto")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
