"use client";

/**
 * Cart — shared shopping cart for menu (kuliner) and catalog (retail) sections.
 *
 * Usage:
 *   Wrap your template root with <CartProvider waPhone="628xxx">.
 *   Use useCart() anywhere inside to access cart state and actions.
 *   Renders a popover at the top-right corner when the cart button is clicked.
 */

import React, { createContext, useContext, useState, useCallback, useRef, useEffect, useMemo } from "react";
import { InquiryButton, inquiryLabel, type InquiryMode, type InquirySeller } from "./inquiry-button";
import { ShoppingCart, X, Plus, Minus, Trash2, MessageSquare, ArrowLeft, CheckCircle, CreditCard, Truck, RotateCcw, Building2, QrCode, Wallet, Banknote } from "lucide-react";

import type { ItemVariantGroup, PaymentConfig } from "@/components/templates/types";
import { formatIdNumber, formatPriceWithAmount } from "@/lib/utils";
import { SITE_URL } from "@/lib/site-config";
import { CheckoutShipping } from "@/components/checkout-shipping";
import type { ShippingChoice } from "@/lib/shipping";
import { CheckoutVoucher } from "@/components/checkout-voucher";
import type { AppliedVoucher } from "@/lib/checkout-voucher";
import { KIND_CONFIG, useProductKind } from "@/components/sections/product/kind-config";

/**
 * Resolves the selection bounds for a variant group.
 * - `single` groups always allow at most one option.
 * - `multiple` groups allow up to `max` (default: all options).
 * - `min` defaults to 1 when the group is required, otherwise 0.
 */
export function variantGroupBounds(grp: ItemVariantGroup): { min: number; max: number } {
  const optionCount = grp.options?.length ?? 0;
  if (grp.type === "single") {
    return { min: grp.required === true ? 1 : 0, max: 1 };
  }
  const max = typeof grp.max === "number" && grp.max > 0 ? Math.min(grp.max, optionCount) : optionCount;
  const rawMin = typeof grp.min === "number" && grp.min >= 0
    ? grp.min
    : (grp.required === true ? 1 : 0);
  const min = Math.min(rawMin, max);
  return { min, max };
}

export function PaymentMethodIcon({ type, className = "w-3.5 h-3.5 shrink-0" }: { type?: string; className?: string }) {
  switch (type) {
    case "transfer":
      return <Building2 className={className} />;
    case "qris":
      return <QrCode className={className} />;
    case "ewallet":
      return <Wallet className={className} />;
    case "cod":
      return <Banknote className={className} />;
    default:
      return <CreditCard className={className} />;
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SelectedVariant {
  group_id: string;
  group_name: string;
  option_id: string;
  option_name: string;
  price_delta?: number;
  price_display?: string;
}

export interface CartItem {
  id: string;         // unique line id: `${base_id}` or `${base_id}__${variantSignature}`
  /** Stable id of the underlying item (without the variant signature). Used to
   *  group all variant lines of the same item (badge count) without parsing ids. */
  base_id?: string;
  name: string;
  /** Legacy display string kept for backward compat with templates that pass price directly */
  price: string | null;
  /** Numeric amount (e.g. 15.99, 25000) for subtotal calculation. null = custom/nego price */
  price_amount?: number | null;
  /** Formatted display label (e.g. "$15.99", "Rp 25.000") */
  price_display?: string | null;
  category: string;
  qty: number;
  selected_variants?: SelectedVariant[];
  /** Optional per-line note from the customer (e.g. "tanpa bawang"). */
  note?: string;
}

interface CartContextValue {
  items: CartItem[];
  totalQty: number;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  remove: (id: string) => void;
  setItemNote: (id: string, note: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  previewMode: boolean;
  primaryColor: string;
  primaryFg: string;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null);

/** false = situs tidak menerima pesanan: keranjang disembunyikan. */
export const OrderingContext = createContext(true);
/** "chat"/"lead": tanpa keranjang, tombol produk membuka WhatsApp atau formulir. */
export const InquiryContext = createContext<InquiryMode | null>(null);
const SellerContext = createContext<InquirySeller>({ waPhone: "" });

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

// ─── Site payments context ──────────────────────────────────────────────────
// Exposes the display-only payments/shipping config to chrome rendered outside
// the cart popover (e.g. the footer trust strip). Defaults to empty so consumers
// outside a CartProvider (showcase, admin previews) simply render nothing.

export interface SitePaymentsValue {
  payments?: PaymentConfig | null;
  language?: "id" | "en";
}

const SitePaymentsContext = createContext<SitePaymentsValue>({});

// Seller-configured rules (store open/closed, minimum order). Provided by the
// public site page; templates need no changes. The API enforces the same rules.
export interface StoreRules {
  accepting_orders: boolean;
  closed_message: string;
  min_order_amount: number;
}
export const StoreRulesContext = createContext<StoreRules | null>(null);

/** Set on the public site when the store prices shipping automatically. */
export const ShippingContext = createContext<{ siteId: number } | null>(null);
/** Set on the public site when the store has vouchers buyers can use. */
export const VoucherContext = createContext<{ siteId: number } | null>(null);

export function useSitePayments(): SitePaymentsValue {
  return useContext(SitePaymentsContext);
}

// ─── Persistence helpers ────────────────────────────────────────────────────

const CART_STORAGE_PREFIX = "webjoz_cart";

/**
 * Builds a per-site localStorage key. Scopes by phone + brand when available,
 * otherwise falls back to the current host + path so unrelated sites don't share.
 */
function cartStorageKey(waPhone?: string, brandName?: string): string {
  const wa = (waPhone || "").replace(/\D/g, "");
  const brand = (brandName || "").trim().toLowerCase().replace(/\s+/g, "-");
  const scope = `${wa}|${brand}`.replace(/[^a-z0-9|_-]/g, "");
  if (scope !== "|") return `${CART_STORAGE_PREFIX}:${scope}`;
  if (typeof window !== "undefined") {
    const loc = `${window.location.host}${window.location.pathname}`.replace(/[^a-z0-9]/gi, "-");
    return `${CART_STORAGE_PREFIX}:loc:${loc}`;
  }
  return `${CART_STORAGE_PREFIX}:default`;
}

/** Drops malformed entries from persisted data so a bad payload can't break the cart. */
function sanitizeCartItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((it): it is CartItem =>
    !!it && typeof it === "object" &&
    typeof (it as CartItem).id === "string" &&
    typeof (it as CartItem).name === "string" &&
    typeof (it as CartItem).qty === "number" &&
    (it as CartItem).qty > 0
  );
}

// ─── Provider ─────────────────────────────────────────────────────────────────

interface CartProviderProps {
  children: React.ReactNode;
  waPhone: string;
  brandName?: string;
  previewMode?: boolean;
  /** Pratinjau dashboard: panel selalu terbuka berisi item ini, tanpa mengunci scroll halaman. */
  demoItems?: CartItem[];
  /** section_variants.cart; unknown or empty = popover */
  variant?: string;
  /** Resolved primary color (hex/rgb), used directly in CartPopover buttons to avoid CSS-var scope issues */
  primaryColor?: string;
  /** Foreground color on primaryColor background (defaults to #fff) */
  primaryFg?: string;
  /** Site language for the payment/shipping block labels */
  language?: "id" | "en";
  /** Display-only payment methods & shipping config from site content */
  payments?: PaymentConfig | null;
  onSubmitLead?: (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
    shipping_address?: string;
    notes?: string;
    type?: string;
    total_amount?: number | null;
    payload?: string;
  }) => Promise<string | void>;
}

export function CartProvider({ children, waPhone, brandName, previewMode, primaryColor, primaryFg, language, payments, onSubmitLead, variant, demoItems }: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>(demoItems ?? []);
  const [openState, setOpen] = useState(false);
  const isDemo = Boolean(demoItems);
  const open = isDemo || openState;

  // Persist the cart to localStorage so it survives a page refresh. Scoped per
  // site (phone/brand, falling back to the current URL) so carts from different
  // businesses never mix. Disabled in editor/preview mode to avoid polluting a
  // merchant's real cart and because preview content changes frequently.
  const ordering = useContext(OrderingContext);
  const storageKey = useMemo(() => cartStorageKey(waPhone, brandName), [waPhone, brandName]);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || previewMode) return;
    let restored: CartItem[] | null = null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) restored = sanitizeCartItems(JSON.parse(raw));
    } catch {
      /* ignore corrupt or unavailable storage */
    }
    // Deferred so we don't call setState synchronously inside the effect
    // (react-hooks/set-state-in-effect) and so the save effect below never
    // overwrites stored data with the initial empty state before hydration.
    queueMicrotask(() => {
      if (restored && restored.length > 0) setItems(restored);
      hydratedRef.current = true;
    });
  }, [storageKey, previewMode]);

  useEffect(() => {
    if (typeof window === "undefined" || previewMode || !hydratedRef.current) return;
    try {
      if (items.length === 0) {
        window.localStorage.removeItem(storageKey);
      } else {
        window.localStorage.setItem(storageKey, JSON.stringify(items));
      }
    } catch {
      /* ignore quota or unavailable storage */
    }
  }, [items, storageKey, previewMode]);

  const totalQty = items.reduce((s, i) => s + i.qty, 0);

  const add = useCallback((item: Omit<CartItem, "qty">, qty: number = 1) => {
    const amount = Math.max(1, Math.floor(qty) || 1);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => i.id === item.id ? { ...i, qty: i.qty + amount } : i);
      }
      return [...prev, { ...item, qty: amount }];
    });
  }, []);

  const increment = useCallback((id: string) => {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, qty: i.qty + 1 } : i));
  }, []);

  const decrement = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (!target || target.qty <= 1) return prev.filter((i) => i.id !== id);
      return prev.map((i) => i.id === id ? { ...i, qty: i.qty - 1 } : i);
    });
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const setItemNote = useCallback((id: string, note: string) => {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, note } : i));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const resolvedPrimary = primaryColor ?? "#4F46E5";
  const resolvedPrimaryFg = primaryFg ?? "#ffffff";

  return (
    <CartContext.Provider value={{ items, totalQty, add, increment, decrement, remove, setItemNote, clear, open, setOpen, previewMode: !!previewMode, primaryColor: resolvedPrimary, primaryFg: resolvedPrimaryFg }}>
      <SitePaymentsContext.Provider value={{ payments, language }}>
        <SellerContext.Provider value={{ waPhone, brandName, onSubmitLead }}>{children}</SellerContext.Provider>
      </SitePaymentsContext.Provider>
      {ordering && <CartPopover isDemo={isDemo} variant={variant} waPhone={waPhone} brandName={brandName} onSubmitLead={onSubmitLead} language={language} payments={payments} />}
    </CartContext.Provider>
  );
}

// ─── Floating Cart Button ─────────────────────────────────────────────────────

export function CartFab({ colorStyle }: { colorStyle?: React.CSSProperties }) {
  const { totalQty, setOpen } = useCart();
  const ordering = useContext(OrderingContext);
  if (totalQty === 0) return null;

  if (!ordering) return null;
  return (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-label={`Lihat keranjang (${totalQty} item)`}
      className="fixed top-20 right-4 z-[200] flex items-center justify-center w-11 h-11 rounded-full shadow-lg cursor-pointer transition-all hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2"
      style={{
        background: "var(--dt-primary, var(--primary))",
        color: "var(--dt-primary-foreground, #fff)",
        ...colorStyle,
      }}
    >
      <ShoppingCart className="w-5 h-5" />
      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center px-1 rounded-full text-[10px] font-bold leading-none shadow-md"
        style={{
          background: "var(--dt-accent, #ef4444)",
          color: "#fff",
        }}
      >
        {totalQty > 99 ? "99+" : totalQty}
      </span>
    </button>
  );
}

// Helper: hides "Hubungi kami" placeholder prices from item cards.
export function isPlaceholderPrice(price?: string | null): boolean {
  if (!price) return true;
  const lower = price.toLowerCase().trim();
  return lower === "hubungi kami" || lower === "hubungi" || lower === "-" || lower === "";
}

interface AddToCartButtonProps {
  itemId: string;
  itemName: string;
  itemPrice: string | null | undefined;
  itemPriceAmount?: number | null;
  itemPriceDisplay?: string | null;
  /** Optional promo price shown in link-through; used to compute effective price */
  itemPromoPriceAmount?: number | null;
  itemPromoPriceDisplay?: string | null;
  discountLabel?: string | null;
  itemDescription?: string | null;
  category: string;
  className?: string;
  style?: React.CSSProperties;
  variant?: "light" | "dark" | "dynamic";
  /** When true the button is shown as disabled (item out of stock) */
  disabled?: boolean;
  /** Optional variant groups for customization */
  variant_groups?: ItemVariantGroup[] | null;
  /** "only": tombol ikon tanpa teks; "leading": ikon keranjang + teks */
  icon?: "only" | "leading";
}

// ─── Add-to-Cart Button ────────────────────────────────────────────────────────

export function AddToCartButton({
  itemId, itemName, itemPrice, itemPriceAmount, itemPriceDisplay, itemPromoPriceAmount, itemPromoPriceDisplay, discountLabel, itemDescription, category,
  className, style, variant = "dynamic", disabled = false, variant_groups, icon,
}: AddToCartButtonProps) {
  const { items, add, increment, decrement } = useCart();
  const ordering = useContext(OrderingContext);
  const inquiry = useContext(InquiryContext);
  const seller = useContext(SellerContext);
  const { language } = useSitePayments();
  const isEN = language === "en";
  const [selectorOpen, setSelectorOpen] = useState(false);
  // Services are inquired/booked, not "added to a cart": label the button by kind.
  const ctaMode = KIND_CONFIG[useProductKind()].ctaMode;
  const addLabel =
    ctaMode === "inquiry" ? (isEN ? "Choose" : "Pilih") :
    ctaMode === "booking" ? (isEN ? "Book" : "Pesan") :
    (isEN ? "Add" : "Tambah");

  // Ikon keranjang hanya untuk jenis yang memang masuk keranjang
  const LeadIcon = icon && ctaMode === "cart" ? ShoppingCart : Plus;
  // Ikon saja hanya untuk keranjang: "Pesan"/"Pilih" tidak terbaca dari ikon "+".
  const iconOnly = icon === "only" && ctaMode === "cart";
  if (icon === "only" && !iconOnly) className = `${className ?? ""} px-4`;

  const hasVariants = Boolean(variant_groups && variant_groups.length > 0);

  // Effective price: use promo only when it is a valid, lower price than normal
  const hasPromo = typeof itemPromoPriceAmount === "number" && itemPromoPriceAmount > 0 &&
    (typeof itemPriceAmount !== "number" || itemPriceAmount <= 0 || itemPromoPriceAmount < itemPriceAmount);
  const effectiveAmount = hasPromo ? itemPromoPriceAmount : itemPriceAmount;
  const effectiveDisplay = hasPromo
    ? (itemPromoPriceDisplay || formatPriceWithAmount(itemPromoPriceAmount as number, itemPriceDisplay || itemPrice || null))
    : (itemPriceDisplay || itemPrice);

  // If item has variants, count all matching items in cart regardless of variant
  const totalItemQty = items
    .filter((i) => i.base_id === itemId || i.id === itemId)
    .reduce((s, i) => s + i.qty, 0);

  if (inquiry && !disabled && !hasVariants) {
    return (
      <InquiryButton mode={inquiry} seller={seller} itemName={itemName} price={effectiveDisplay} isEN={isEN} kind={ctaMode} className={className} style={style} />
    );
  }

  if (!ordering && !inquiry) return null;

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-11 sm:min-h-0 ${className ?? ""} opacity-50 cursor-not-allowed`}
        style={style}
        aria-label={`${itemName} ${isEN ? "unavailable" : "tidak tersedia"}`}
        title={isEN ? "Item unavailable" : "Item tidak tersedia"}
      >
        <span>{isEN ? "Out of stock" : "Habis"}</span>
      </button>
    );
  }

  // If item has variants, button opens the Variant Selector Modal
  if (hasVariants) {
    return (
      <>
        <button
          type="button"
          onClick={() => setSelectorOpen(true)}
          className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-11 sm:min-h-0 ${className ?? ""}`}
          style={style}
          aria-label={`${isEN ? "Choose options for" : "Pilih opsi untuk"} ${itemName}`}
        >
          {inquiry ? <span>{inquiryLabel(inquiry, seller, isEN, ctaMode)}</span> : <>
          <LeadIcon className="w-3.5 h-3.5 shrink-0" />
          {iconOnly
            ? totalItemQty > 0 && <span className="text-xs font-bold tabular-nums">{totalItemQty}</span>
            : <span>{totalItemQty > 0 ? `${isEN ? "Choose Options" : "Pilih Opsi"} (${totalItemQty})` : (isEN ? "Choose Options" : "Pilih Opsi")}</span>}
          </>}
        </button>
        {selectorOpen && (
          <VariantSelectorModal
            itemId={itemId}
            itemName={itemName}
            itemPrice={itemPrice}
            itemPriceAmount={effectiveAmount}
            itemPriceDisplay={effectiveDisplay}
            itemPriceNormalDisplay={itemPriceDisplay || itemPrice}
            hasPromo={hasPromo}
            itemDescription={itemDescription}
            category={category}
            variant_groups={variant_groups!}
            inquiry={inquiry ? { mode: inquiry, seller, kind: ctaMode } : undefined}
            onClose={() => setSelectorOpen(false)}
          />
        )}
      </>
    );
  }

  // Standard non-variant button behavior
  const existing = items.find((i) => i.id === itemId);
  const qty = existing?.qty ?? 0;

  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => add({
          id: itemId,
          base_id: itemId,
          name: itemName,
          price: effectiveDisplay ?? null,
          price_amount: effectiveAmount ?? null,
          price_display: effectiveDisplay ?? null,
          category,
        })}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-11 sm:min-h-0 ${className ?? ""}`}
        style={style}
        aria-label={`${addLabel} ${itemName}${ctaMode === "cart" ? (isEN ? " to cart" : " ke keranjang") : ""}`}
      >
        <LeadIcon className={`${iconOnly ? "w-4 h-4" : "w-3.5 h-3.5"} shrink-0`} />
        {!iconOnly && <span>{addLabel}</span>}
      </button>
    );
  }

  return (
    <div className={`${className ?? "w-full flex items-center rounded-xl"} flex items-center !justify-between !gap-0 !px-0`} role="group" aria-label={`${isEN ? "Quantity" : "Jumlah"} ${itemName}`} style={style}>
      <button
        type="button"
        onClick={() => decrement(itemId)}
        className="flex-shrink-0 w-10 h-full flex items-center justify-center cursor-pointer transition-all hover:opacity-80 active:scale-90 focus:outline-none"
        style={{ color: style?.color ?? "inherit" }}
        aria-label={isEN ? "Decrease" : "Kurangi"}
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="flex-1 text-center text-sm font-black tabular-nums select-none"
        style={{ color: style?.color ?? "inherit" }}>
        {qty}
      </span>
      <button
        type="button"
        onClick={() => increment(itemId)}
        className="flex-shrink-0 w-10 h-full flex items-center justify-center cursor-pointer transition-all hover:opacity-80 active:scale-90 focus:outline-none"
        style={{ color: style?.color ?? "inherit" }}
        aria-label={isEN ? "Increase" : "Tambah"}
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── Variant Selector Modal ───────────────────────────────────────────────────

interface VariantSelectorModalProps {
  itemId: string;
  itemName: string;
  itemPrice: string | null | undefined;
  itemPriceAmount?: number | null;
  itemPriceDisplay?: string | null;
  /** Normal (pre-discount) display label for a stuck-out price when promo is active */
  itemPriceNormalDisplay?: string | null;
  hasPromo?: boolean;
  itemDescription?: string | null;
  category: string;
  variant_groups: ItemVariantGroup[];
  /** Mode chat/formulir: pilihan varian ikut di pertanyaan, bukan masuk keranjang. */
  inquiry?: { mode: InquiryMode; seller: InquirySeller; kind: "cart" | "booking" | "inquiry" };
  onClose: () => void;
}

export function VariantSelectorModal({
  itemId, itemName, itemPrice, itemPriceAmount, itemPriceDisplay, itemPriceNormalDisplay, hasPromo, itemDescription, category,
  variant_groups, inquiry, onClose,
}: VariantSelectorModalProps) {
  const { add, primaryColor, primaryFg } = useCart();
  const { language } = useSitePayments();
  const isEN = language === "en";
  const [qty, setQty] = useState(1);

  // Initialize selected options map: groupId -> optionId[]
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const grp of variant_groups) {
      const bounds = variantGroupBounds(grp);
      if (grp.type === "single" && bounds.min >= 1 && grp.options.length > 0) {
        const firstAvailable = grp.options.find((o) => o.is_available !== false);
        init[grp.id] = firstAvailable ? [firstAvailable.id] : [];
      } else {
        init[grp.id] = [];
      }
    }
    return init;
  });

  const handleSelectOption = (group: ItemVariantGroup, optionId: string) => {
    const target = group.options.find((o) => o.id === optionId);
    if (target && target.is_available === false) return;
    setSelectedMap((prev) => {
      if (group.type === "single") {
        const bounds = variantGroupBounds(group);
        const current = prev[group.id] || [];
        if (bounds.min === 0 && current.includes(optionId)) {
          return { ...prev, [group.id]: [] };
        }
        return { ...prev, [group.id]: [optionId] };
      }
      const bounds = variantGroupBounds(group);
      const current = prev[group.id] || [];
      const exists = current.includes(optionId);
      if (exists) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }
      // Ignore selections beyond the max instead of silently exceeding it.
      if (current.length >= bounds.max) return prev;
      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  // Compute live price delta and selected list
  let totalDelta = 0;
  const selectedVariants: SelectedVariant[] = [];
  const optionKeys: string[] = [];

  for (const grp of variant_groups) {
    const chosenIds = selectedMap[grp.id] || [];
    for (const optId of chosenIds) {
      const opt = grp.options.find((o) => o.id === optId);
      if (opt) {
        if (typeof opt.price_delta === "number") totalDelta += opt.price_delta;
        selectedVariants.push({
          group_id: grp.id,
          group_name: grp.name,
          option_id: opt.id,
          option_name: opt.name,
          price_delta: opt.price_delta,
          price_display: opt.price_display,
        });
        optionKeys.push(opt.id);
      }
    }
  }

  // Validate required groups
  const isValid = variant_groups.every((grp) => {
    const bounds = variantGroupBounds(grp);
    const count = (selectedMap[grp.id] || []).length;
    return count >= bounds.min && count <= bounds.max;
  });

  const hasNumericBase = typeof itemPriceAmount === "number" && itemPriceAmount > 0;
  const computedTotalAmount = hasNumericBase ? itemPriceAmount! + totalDelta : null;

  const handleAddToCart = () => {
    if (!isValid) return;
    // Build a collision-safe variant signature: option ids are URL-encoded
    // before joining so a delimiter inside an id can't be confused with the
    // separator (e.g. ["a_b","c"] vs ["a","b_c"]).
    const variantSignature = optionKeys.length > 0
      ? optionKeys.map((k) => encodeURIComponent(k)).sort().join("|")
      : "default";
    const cartItemId = `${itemId}__${variantSignature}`;

    // Format display label from the numeric amount, not by parsing the label
    let formattedPriceDisplay = itemPriceDisplay || itemPrice || null;
    if (computedTotalAmount !== null) {
      formattedPriceDisplay = formatPriceWithAmount(computedTotalAmount, itemPriceDisplay || itemPrice);
    }

    add({
      id: cartItemId,
      base_id: itemId,
      name: itemName,
      price: itemPrice ?? null,
      price_amount: computedTotalAmount,
      price_display: formattedPriceDisplay,
      category,
      selected_variants: selectedVariants,
    }, qty);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal
      aria-label={`${isEN ? "Choose variants for" : "Pilih varian"} ${itemName}`}
    >
      <div
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        style={{
          background: "var(--dt-bg, #fff)",
          color: "var(--dt-text, #1e293b)",
          border: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 12%, transparent)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-4 pb-3 border-b" style={{ borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 10%, transparent)" }}>
          <div className="min-w-0 flex-1 pr-2">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block">{category}</span>
            <h3 className="text-base font-bold truncate leading-tight mt-0.5">{itemName}</h3>
            {itemPriceDisplay || itemPrice ? (
              <span className="text-xs font-semibold block mt-1" style={{ color: "var(--dt-primary, #4F46E5)" }}>
                {hasPromo && itemPriceNormalDisplay ? (
                  <>
                    <span className="line-through opacity-50 mr-1.5">{itemPriceNormalDisplay}</span>
                  </>
                ) : null}
                {itemPriceDisplay || itemPrice}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:opacity-70 cursor-pointer transition-opacity"
            aria-label={isEN ? "Close" : "Tutup"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body — Variant Groups */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {variant_groups.map((grp) => {
            const chosen = selectedMap[grp.id] || [];
            const bounds = variantGroupBounds(grp);
            let hint: string;
            if (grp.type === "single") {
              hint = bounds.min >= 1 ? (isEN ? "Select 1 (Required)" : "Pilih 1 (Wajib)") : (isEN ? "Select 1 (Optional)" : "Pilih 1 (Opsional)");
            } else if (bounds.min >= 1 && bounds.max < grp.options.length) {
              hint = isEN ? `Select ${bounds.min}–${bounds.max}` : `Pilih ${bounds.min}–${bounds.max}`;
            } else if (bounds.min >= 1) {
              hint = isEN ? `Select min. ${bounds.min}` : `Pilih min. ${bounds.min}`;
            } else if (bounds.max < grp.options.length) {
              hint = isEN ? `Max. ${bounds.max}` : `Maks. ${bounds.max}`;
            } else {
              hint = isEN ? "Multiple Selection Allowed" : "Boleh Pilih Banyak";
            }
            return (
              <div key={grp.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{grp.name}</span>
                  <span className="text-[9px] font-medium px-2 py-0.5 rounded-full"
                    style={{
                      background: "color-mix(in srgb, var(--dt-primary, #4F46E5) 10%, transparent)",
                      color: "var(--dt-primary, #4F46E5)",
                    }}
                  >
                    {hint}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {grp.options.map((opt) => {
                    const isSelected = chosen.includes(opt.id);
                    const soldOut = opt.is_available === false;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(grp, opt.id)}
                        disabled={soldOut}
                        className={`flex items-center justify-between p-2.5 rounded-xl text-xs font-medium border transition-all text-left ${
                          soldOut
                            ? "cursor-not-allowed opacity-50 border-black/10 dark:border-white/10"
                            : isSelected
                              ? "cursor-pointer border-primary ring-1 ring-primary"
                              : "cursor-pointer border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20"
                        }`}
                        style={{
                          background: isSelected
                            ? "color-mix(in srgb, var(--dt-primary, #4F46E5) 12%, transparent)"
                            : "color-mix(in srgb, var(--dt-text, #1e293b) 3%, transparent)",
                          color: isSelected ? "var(--dt-primary, #4F46E5)" : "inherit",
                        }}
                      >
                        <span className={`truncate mr-1 ${soldOut ? "line-through" : ""}`}>{opt.name}</span>
                        {soldOut ? (
                          <span className="text-[10px] font-bold uppercase tracking-wide opacity-70 shrink-0">{isEN ? "Sold out" : "Habis"}</span>
                        ) : opt.price_display || (typeof opt.price_delta === "number" && opt.price_delta !== 0) ? (
                          <span className={`text-[10px] font-bold opacity-80 shrink-0 ${typeof opt.price_delta === "number" && opt.price_delta < 0 ? "text-emerald-600 dark:text-emerald-400" : ""}`}>
                            {opt.price_display || (opt.price_delta! > 0 ? `+${formatIdNumber(opt.price_delta!)}` : `-${formatIdNumber(Math.abs(opt.price_delta!))}`)}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t shrink-0 space-y-3" style={{ borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 10%, transparent)" }}>
          <div className="flex items-center justify-between gap-3">
            <div className={`flex items-center gap-2 ${inquiry ? "invisible" : ""}`}>
              <span className="text-xs font-bold">{isEN ? "Quantity" : "Jumlah"}</span>
              <div className="flex items-center rounded-xl border overflow-hidden" style={{ borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)" }}>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  className="w-8 h-8 flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={isEN ? "Decrease quantity" : "Kurangi jumlah"}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-8 h-8 flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5"
                  aria-label={isEN ? "Increase quantity" : "Tambah jumlah"}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] opacity-60 block">Total</span>
              <span className="text-sm font-bold" style={{ color: "var(--dt-primary, #4F46E5)" }}>
                {computedTotalAmount !== null
                  ? formatPriceWithAmount(computedTotalAmount * qty, itemPriceDisplay || itemPrice)
                  : (itemPriceDisplay || itemPrice || "-")}
              </span>
            </div>
          </div>

          {inquiry ? (
            isValid ? (
              <InquiryButton
                mode={inquiry.mode}
                seller={inquiry.seller}
                kind={inquiry.kind}
                isEN={isEN}
                itemName={selectedVariants.length ? `${itemName} - ${selectedVariants.map((v) => v.option_name).join(", ")}` : itemName}
                price={computedTotalAmount !== null ? formatPriceWithAmount(computedTotalAmount, itemPriceDisplay || itemPrice) : itemPriceDisplay || itemPrice}
                className="w-full rounded-xl py-3 text-sm font-bold"
                style={{ background: primaryColor, color: primaryFg }}
              />
            ) : (
              <p className="text-center text-xs opacity-60">{isEN ? "Choose the required options first." : "Pilih opsi wajib dulu."}</p>
            )
          ) : (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isValid}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: primaryColor,
              color: primaryFg,
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{qty > 1 ? `${isEN ? "Add" : "Tambah"} ${qty}` : (isEN ? "Add" : "Tambah")}</span>
          </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Subtotal Helper ──────────────────────────────────────────────────────────

export interface SubtotalResult {
  /** Numeric sum of all items with a defined price_amount */
  total: number;
  /** True when at least one item has no price_amount (custom / nego pricing) */
  hasCustomPricing: boolean;
}

/**
 * Computes the subtotal from cart items.
 * Items without price_amount are counted as custom-pricing and excluded from total.
 */
export function computeSubtotal(items: CartItem[]): SubtotalResult {
  let total = 0;
  let hasCustomPricing = false;
  for (const item of items) {
    if (typeof item.price_amount === "number" && item.price_amount > 0) {
      total += item.price_amount * item.qty;
    } else {
      hasCustomPricing = true;
    }
  }
  return { total, hasCustomPricing };
}

// ─── Panel shells (section_variants.cart) ──────────────────────────────────

const CART_SHELLS = {
  popover: { className: "top-20 right-4 w-80 max-h-[85vh] animate-in fade-in zoom-in-95 duration-200", radius: "var(--dt-radius, 0.75rem)", maxWidth: "calc(100vw - 2rem)", backdrop: false },
  drawer: { className: "inset-y-0 right-0 w-96 animate-in slide-in-from-right duration-300", radius: "0", maxWidth: "100vw", backdrop: true },
  "bottom-sheet": { className: "inset-x-0 bottom-0 mx-auto w-full max-h-[85dvh] pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-bottom duration-300", radius: "1.25rem 1.25rem 0 0", maxWidth: "32rem", backdrop: true },
} as const;

// ─── Cart Popover ─────────────────────────────────────────────────────────────

function buildWAMessage(items: CartItem[], brandName?: string): string {
  const lines: string[] = [];
  lines.push(`Halo${brandName ? " *" + brandName + "*" : ""}! Saya ingin memesan:`);
  lines.push("");

  const byCategory: Record<string, CartItem[]> = {};
  items.forEach((item) => {
    if (!byCategory[item.category]) byCategory[item.category] = [];
    byCategory[item.category].push(item);
  });

  const { total, hasCustomPricing } = computeSubtotal(items);

  Object.entries(byCategory).forEach(([cat, catItems]) => {
    lines.push(`*${cat}*`);
    catItems.forEach((item) => {
      // Prefer price_display, fall back to legacy price string
      const displayLabel = item.price_display || item.price;
      const isReal = displayLabel && !isPlaceholderPrice(displayLabel);

      let lineTotal = "";
      if (typeof item.price_amount === "number" && item.price_amount > 0 && item.qty > 1) {
        // Show per-item line total when qty > 1
        const itemTotal = item.price_amount * item.qty;
        lineTotal = ` = ${isReal ? formatPriceWithAmount(itemTotal, displayLabel) : formatIdNumber(itemTotal)}`;
      }

      const variantStr = item.selected_variants && item.selected_variants.length > 0
        ? ` (${item.selected_variants.map((v) => `${v.group_name}: ${v.option_name}`).join(", ")})`
        : "";

      const priceStr = isReal ? ` [${displayLabel}${lineTotal}]` : "";
      lines.push(`• ${item.qty}x ${item.name}${variantStr}${priceStr}`);
      if (item.note && item.note.trim()) {
        lines.push(`   ↳ Catatan: ${item.note.trim()}`);
      }
    });
  });

  lines.push("");

  if (total > 0) {
    lines.push(`*Subtotal: ${formatIdNumber(total)}*${hasCustomPricing ? " + harga item lainnya" : ""}`);
  }

  if (hasCustomPricing && total === 0) {
    lines.push("Mohon konfirmasi harga & ketersediaan. Terima kasih!");
  } else if (hasCustomPricing) {
    lines.push("Mohon konfirmasi harga item yang belum tercantum. Terima kasih!");
  } else {
    lines.push("Mohon konfirmasi ketersediaan. Terima kasih!");
  }

  return lines.join("\n");
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  return "62" + digits;
}

function CartPopover({ isDemo, variant, waPhone, brandName, onSubmitLead, language, payments }: {
  isDemo?: boolean;
  variant?: string;
  waPhone: string;
  brandName?: string;
  language?: "id" | "en";
  payments?: PaymentConfig | null;
  onSubmitLead?: (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
    shipping_address?: string;
    notes?: string;
    type?: string;
    total_amount?: number | null;
    payload?: string;
    shipping_destination_id?: number;
    shipping_courier?: string;
    shipping_service?: string;
    voucher_code?: string;
    privacy_consent?: boolean;
  }) => Promise<string | void>;
}) {
  const { items, open, setOpen, increment, decrement, remove, setItemNote, clear, totalQty, primaryColor, primaryFg } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const [leadLoading, setLeadLoading] = useState(false);

  // Checkout form states
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderNo, setOrderNo] = useState<string>("");
  // Prepared WhatsApp message for the seller; opened by a button on the success screen.
  const [waUrl, setWaUrl] = useState<string>("");
  const [noteOpen, setNoteOpen] = useState<Record<string, boolean>>({});
  const [orderError, setOrderError] = useState<string | null>(null);
  const storeRules = useContext(StoreRulesContext);
  const shipping = useContext(ShippingContext);
  const [shippingChoice, setShippingChoice] = useState<ShippingChoice | null>(null);
  const vouchers = useContext(VoucherContext);
  const [voucher, setVoucher] = useState<AppliedVoucher | null>(null);
  const [pickedPayment, setPickedPayment] = useState("");

  useEffect(() => {
    if (!open) {
      setShowForm(false);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setCustomerAddress("");
      setCustomerNotes("");
      setShippingChoice(null);
      setVoucher(null);
      setIsSuccess(false);
      setOrderNo("");
      setWaUrl("");
      setOrderError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const escHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", escHandler);
    return () => document.removeEventListener("keydown", escHandler);
  }, [open, setOpen]);

  const isWaEmpty = !waPhone || waPhone.trim() === "" || waPhone.trim() === "0" || waPhone.trim() === "62";
  const isEN = language === "en";

  const payMethods = payments?.show === false ? [] : (payments?.methods ?? []).filter((m) => (m.label || "").trim() && m.enabled !== false);
  const chosenPayment = payMethods.length === 1 ? payMethods[0] : payMethods.find((m, i) => `${i}:${m.label}` === pickedPayment);

  const storeBlock: string | null = (() => {
    if (!storeRules) return null;
    if (!storeRules.accepting_orders) {
      return storeRules.closed_message.trim() || (isEN ? "The store is not accepting orders right now." : "Toko sedang tidak menerima pesanan.");
    }
    const { total } = computeSubtotal(items);
    if (storeRules.min_order_amount > 0 && total > 0 && total < storeRules.min_order_amount) {
      const min = formatIdNumber(storeRules.min_order_amount);
      return isEN ? `Minimum order is ${min}.` : `Minimal pesanan ${min}.`;
    }
    return null;
  })();

  /* Dipakai di keranjang dan formulir: pilihan harus terlihat saat divalidasi. */
  const paymentBlock = () => {
                const methods = payMethods;
                const hasBlock = methods.length > 0 || !!payments?.shipping_note || !!payments?.return_policy;
                if (!hasBlock || payments?.show === false) return null;
                const blockTitle = payments?.title?.trim() || (isEN ? "Payment Methods & Shipping" : "Metode Pembayaran & Pengiriman");
                return (
                  <div
                    className="rounded-2xl p-3 space-y-2.5 text-xs transition-colors"
                    style={{
                      background: "color-mix(in srgb, var(--dt-text, #0f172a) 3%, transparent)",
                      border: "1px solid color-mix(in srgb, var(--dt-text, #0f172a) 8%, transparent)",
                    }}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-70">
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      <span>{blockTitle}</span>
                    </div>

                    {methods.length > 0 && (
                      <div className="space-y-1.5">
                        {methods.map((m, mi) => {
                          const key = `${mi}:${m.label}`;
                          const picked = chosenPayment === m;
                          return (
                            <label
                              key={key}
                              className="block cursor-pointer rounded-xl border px-2.5 py-1.5 text-[11px]"
                              style={{
                                background: "color-mix(in srgb, var(--dt-surface, #ffffff) 80%, transparent)",
                                borderColor: picked ? "var(--dt-primary, #4F46E5)" : "color-mix(in srgb, var(--dt-text, #0f172a) 8%, transparent)",
                              }}
                            >
                              <span className="flex items-center gap-1.5">
                                <input type="radio" name="wj-payment" checked={picked} onChange={() => { setPickedPayment(key); setOrderError(null); }} />
                                <PaymentMethodIcon type={m.type} className="w-3.5 h-3.5 opacity-60 shrink-0" />
                                <span className="font-semibold truncate">{m.label}</span>
                              </span>
                              {picked && m.detail?.trim() ? (
                                <span className="mt-1 block break-words font-mono text-[11px] opacity-80 select-all">{m.detail}</span>
                              ) : null}
                              {picked && m.type === "qris" && m.image?.trim() ? (
                                <span className="mt-1.5 flex flex-col items-center gap-1">
                                  <img src={m.image} alt={m.label} className="w-32 h-32 object-contain rounded-lg bg-white p-1" />
                                  <span className="text-[9.5px] opacity-50">{isEN ? "Scan the QR code to pay" : "Scan QR untuk membayar"}</span>
                                </span>
                              ) : null}
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {(payments?.shipping_note || payments?.return_policy) && (
                      <div
                        className="pt-2 border-t space-y-1 text-[10.5px]"
                        style={{ borderColor: "color-mix(in srgb, var(--dt-text, #0f172a) 8%, transparent)" }}
                      >
                        {payments?.shipping_note ? (
                          <div className="flex items-start gap-1.5 opacity-75 leading-snug">
                            <Truck className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" />
                            <span>{payments.shipping_note}</span>
                          </div>
                        ) : null}
                        {payments?.return_policy ? (
                          <div className="flex items-start gap-1.5 opacity-75 leading-snug">
                            <RotateCcw className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" />
                            <span>{payments.return_policy}</span>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              };

  const handleCheckout = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (items.length === 0) return;
    if (storeBlock) {
      setOrderError(storeBlock);
      return;
    }

    // Always collect the buyer's own identity first. This lets us save a real
    // order (and prefill WhatsApp) instead of attributing the order to the
    // seller's own WhatsApp number.
    if (!showForm) {
      setShowForm(true);
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      return;
    }
    if (!privacyConsent) {
      setOrderError(
        isEN
          ? "Please tick the box to agree to how your data is used."
          : "Centang persetujuan penggunaan data Anda terlebih dahulu.",
      );
      return;
    }

    if (payMethods.length > 0 && !chosenPayment) {
      setOrderError(isEN ? "Choose a payment method." : "Pilih metode pembayaran.");
      // Daftar metode bisa berada di bawah lipatan formulir.
      Array.from(document.querySelectorAll('input[name="wj-payment"]')).pop()?.scrollIntoView({ block: "nearest" });
      return;
    }

    const buyerName = customerName.trim();
    const buyerPhone = customerPhone.trim();
    const buyerEmail = customerEmail.trim();
    const shippingAddress = customerAddress.trim();
    const paymentLine = chosenPayment ? `${isEN ? "Payment" : "Pembayaran"}: ${chosenPayment.label}` : "";
    const buyerNotes = customerNotes.trim();
    // Ikut di catatan pesanan agar penjual melihatnya tanpa perubahan API.
    const notes = [paymentLine, buyerNotes].filter(Boolean).join("\n");
    const choice = shipping ? shippingChoice : null;
    if (choice && !shippingAddress) {
      setOrderError(isEN ? "Fill in the full shipping address." : "Isi alamat lengkap pengiriman.");
      return;
    }
    const shippingLine = choice
      ? `*${isEN ? "Shipping" : "Ongkir"} (${choice.rate.courier.toUpperCase()} ${choice.rate.service}):* ${formatIdNumber(choice.rate.cost)} — ${choice.destination.label}`
      : "";
    const applied = vouchers ? voucher : null;
    const voucherLine = applied ? `*Voucher ${applied.code}:* -${formatIdNumber(applied.discount)}` : "";

    setLeadLoading(true);
    setOrderError(null);
    try {
      const cartMessage = buildWAMessage(items, brandName);
      let orderNoFromServer: string | void = undefined;

      if (onSubmitLead) {
        const { total } = computeSubtotal(items);
        orderNoFromServer = await onSubmitLead({
          name: buyerName,
          email: buyerEmail,
          phone: buyerPhone,
          message: cartMessage,
          shipping_address: shippingAddress,
          notes,
          type: "order",
          total_amount: total > 0 ? total : null,
          payload: JSON.stringify(items),
          ...(choice && {
            shipping_destination_id: choice.destination.id,
            shipping_courier: choice.rate.courier,
            shipping_service: choice.rate.service,
          }),
          ...(applied && { voucher_code: applied.code }),
          privacy_consent: privacyConsent,
        });
      } else {
        // Simulate submission for preview modes (e.g. site wizard preview)
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      const resolvedOrderNo =
        typeof orderNoFromServer === "string" && orderNoFromServer ? orderNoFromServer : "";

      if (!isWaEmpty) {
        const phone = normalizePhone(waPhone);
        const waLines = [cartMessage, "", `*Nama:* ${buyerName}`, `*No. WhatsApp:* ${buyerPhone}`];
        if (shippingAddress) waLines.push(`*Alamat Pengiriman:*\n${shippingAddress}`);
        if (voucherLine) waLines.push(voucherLine);
        if (shippingLine) waLines.push(shippingLine);
        if (notes) waLines.push(`*Catatan:*\n${notes}`);
        if (resolvedOrderNo) {
          waLines.push(`*No. Pesanan: ${resolvedOrderNo}*`);
          waLines.push(`*${isEN ? "Track / pay" : "Lacak / bayar"}:* ${SITE_URL}/track/${encodeURIComponent(resolvedOrderNo)}${isEN ? "?lang=en" : ""}`);
        }

        // Do not jump to WhatsApp and close the cart: the buyer would never see
        // the order number or the pay/track link. Show them first; WhatsApp is a
        // button (which also avoids popup blockers after an async call).
        setWaUrl(`https://wa.me/${phone}?text=${encodeURIComponent(waLines.join("\n"))}`);
      }

      if (resolvedOrderNo) setOrderNo(resolvedOrderNo);
      setIsSuccess(true);
      clear();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "ERR_VARIANT_INVALID" || code === "ERR_OUT_OF_STOCK" || code === "ERR_STORE_CLOSED" || code === "ERR_MIN_ORDER" || code === "ERR_VOUCHER_INVALID") {
        setOrderError(err instanceof Error ? err.message : "Pesanan tidak valid. Periksa kembali pilihan Anda.");
        return;
      }
      console.error("Failed to submit order:", err);
      setOrderError(err instanceof Error ? err.message : (isEN ? "Failed to send order. Please try again." : "Gagal mengirim pesanan. Silakan coba lagi."));

      // Even when saving fails, the buyer can still reach the seller on
      // WhatsApp with their real identity attached.
      if (!isWaEmpty) {
        const phone = normalizePhone(waPhone);
        const waLines = [buildWAMessage(items, brandName), "", `*Nama:* ${buyerName}`, `*No. WhatsApp:* ${buyerPhone}`];
        if (shippingAddress) waLines.push(`*Alamat Pengiriman:*\n${shippingAddress}`);
        if (shippingLine) waLines.push(shippingLine);
        if (notes) waLines.push(`*Catatan:*\n${notes}`);
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(waLines.join("\n"))}`, "_blank", "noopener,noreferrer");
        setOpen(false);
      }
    } finally {
      setLeadLoading(false);
    }
  };

  const shell = CART_SHELLS[variant as keyof typeof CART_SHELLS] ?? CART_SHELLS.popover;

  useEffect(() => {
    if (!open || isDemo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = shell.backdrop ? document.body.style.overflow : "";
    if (shell.backdrop) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (shell.backdrop) document.body.style.overflow = prevOverflow;
    };
  }, [open, isDemo, shell.backdrop, setOpen]);

  if (!open) return null;

  return (
    <>
    {shell.backdrop && (
      <div className="fixed inset-0 z-[399] bg-black/50 animate-in fade-in duration-200" aria-hidden onClick={() => setOpen(false)} />
    )}
    <div
      ref={panelRef}
      className={`fixed z-[400] flex flex-col shadow-2xl transition-all duration-300 ${shell.className}`}
      role="dialog"
      aria-modal
      aria-label={isEN ? "Order Cart" : "Keranjang Pesanan"}
      style={{
        background: "var(--dt-bg, #fff)",
        color: "var(--dt-text, #1e293b)",
        borderRadius: shell.radius,
        border: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 10%, transparent)",
        maxWidth: shell.maxWidth,
      }}
    >
      {isSuccess ? (
        /* Success Screen */
        <div className="min-h-0 overflow-y-auto flex flex-col items-center justify-center py-10 px-6 text-center gap-4">
          <div className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{
              background: "color-mix(in srgb, var(--dt-primary, var(--primary, #4F46E5)) 15%, transparent)",
              color: "var(--dt-primary, var(--primary, #4F46E5))",
            }}
          >
            <CheckCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base">{isEN ? "Order Sent!" : "Pesanan Dikirim!"}</h3>
            {orderNo && (
              <div className="mx-auto mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
                style={{ background: "color-mix(in srgb, var(--dt-primary, var(--primary, #4F46E5)) 12%, transparent)", color: "var(--dt-primary, var(--primary, #4F46E5))" }}
              >
                {isEN ? "Order No." : "No. Pesanan"}: {orderNo}
              </div>
            )}
            {orderNo && (
              <a
                href={`${SITE_URL}/track/${encodeURIComponent(orderNo)}${isEN ? "?lang=en" : ""}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs font-semibold underline underline-offset-2"
              >
                {isEN ? "Track & pay for this order" : "Lacak & bayar pesanan ini"}
              </a>
            )}
            <p className="text-xs opacity-70 leading-relaxed">
              {isEN ? "Thank you, your order has been saved. The business owner will contact you shortly." : "Terima kasih, pesanan Anda telah tersimpan. Pemilik bisnis akan menghubungi Anda segera."}
            </p>
          </div>
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 text-sm font-bold rounded-lg text-center cursor-pointer transition-all hover:brightness-110 active:scale-[0.98]"
              style={{ background: primaryColor, color: primaryFg }}
            >
              {isEN ? "Send details via WhatsApp" : "Kirim detail via WhatsApp"}
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full py-2.5 text-sm font-bold rounded-lg cursor-pointer transition-all hover:brightness-110 active:scale-[0.98]"
            style={waUrl ? {
              background: "transparent",
              color: "var(--dt-text, #1e293b)",
              border: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 20%, transparent)",
            } : {
              background: primaryColor,
              color: primaryFg,
            }}
          >
            {isEN ? "Close" : "Tutup"}
          </button>
        </div>
      ) : showForm ? (
        /* Order / Lead Form Screen */
        <form onSubmit={handleCheckout} className="flex flex-col flex-1 min-h-0">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 shrink-0"
            style={{ borderBottom: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 8%, transparent)" }}
          >
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors"
              aria-label={isEN ? "Back to cart" : "Kembali ke keranjang"}
              style={{ color: "var(--dt-text, #1e293b)" }}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-sm">{isEN ? "Order Form" : "Form Pemesanan"}</span>
          </div>

          {/* Form Body */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {/* Ringkasan Pesanan */}
            <div className="p-2.5 rounded-lg text-xs space-y-1.5"
              style={{
                background: "color-mix(in srgb, var(--dt-primary, var(--primary, #4F46E5)) 8%, transparent)",
                border: "1px solid color-mix(in srgb, var(--dt-primary, var(--primary, #4F46E5)) 15%, transparent)"
              }}
            >
              <span className="font-bold block opacity-80" style={{ color: "var(--dt-primary, var(--primary, #4F46E5))" }}>
                {isEN ? `Order Summary (${totalQty} items):` : `Ringkasan Pesanan (${totalQty} item):`}
              </span>
              <div className="space-y-1 max-h-[80px] overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center opacity-90">
                    <span className="truncate max-w-[180px]">• {item.name}</span>
                    <span className="font-semibold">{item.qty}x</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide mb-1 opacity-75">{isEN ? "Full Name *" : "Nama Lengkap *"}</label>
              <input
                type="text"
                required
                placeholder={isEN ? "e.g. John Doe" : "Contoh: Budi Santoso"}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border outline-none transition-all focus:ring-1 focus:ring-offset-0"
                style={{
                  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
                  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
                  color: "var(--dt-text, #1e293b)",
                }}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide mb-1 opacity-75">{isEN ? "WhatsApp Number *" : "Nomor WhatsApp *"}</label>
              <input
                type="tel"
                required
                placeholder={isEN ? "e.g. 08123456789" : "Contoh: 08123456789"}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border outline-none transition-all focus:ring-1 focus:ring-offset-0"
                style={{
                  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
                  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
                  color: "var(--dt-text, #1e293b)",
                }}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide mb-1 opacity-75">{isEN ? "Email (optional)" : "Email (opsional)"}</label>
              <input
                type="email"
                maxLength={255}
                autoComplete="email"
                placeholder={isEN ? "To get order updates by email" : "Untuk kabar pesanan lewat email"}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border outline-none transition-all focus:ring-1 focus:ring-offset-0"
                style={{
                  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
                  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
                  color: "var(--dt-text, #1e293b)",
                }}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide mb-1 opacity-75">{isEN ? "Shipping Address" : "Alamat Pengiriman"}</label>
              <textarea
                placeholder={isEN ? "Street, number, city, postal code..." : "Jalan, nomor, kota, kode pos..."}
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 text-xs rounded-lg border outline-none resize-none transition-all focus:ring-1 focus:ring-offset-0"
                style={{
                  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
                  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
                  color: "var(--dt-text, #1e293b)",
                }}
              />
            </div>
            {shipping && (
              <CheckoutShipping
                siteId={shipping.siteId}
                items={items}
                isEN={isEN}
                value={shippingChoice}
                onChange={setShippingChoice}
              />
            )}
            {vouchers && computeSubtotal(items).total > 0 && !computeSubtotal(items).hasCustomPricing && (
              <CheckoutVoucher
                siteId={vouchers.siteId}
                subtotal={computeSubtotal(items).total}
                isEN={isEN}
                value={voucher}
                onChange={setVoucher}
              />
            )}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide mb-1 opacity-75">{isEN ? "Notes" : "Catatan"}</label>
              <textarea
                placeholder={isEN ? "Special requests, preferred delivery time..." : "Permintaan khusus, waktu pengiriman..."}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 text-xs rounded-lg border outline-none resize-none transition-all focus:ring-1 focus:ring-offset-0"
                style={{
                  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
                  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
                  color: "var(--dt-text, #1e293b)",
                }}
              />
            </div>
            {paymentBlock()}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 shrink-0 space-y-2"
            style={{ borderTop: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 8%, transparent)" }}
          >
            {(voucher || (shipping && shippingChoice)) && computeSubtotal(items).total > 0 && (
              <div className="flex justify-between text-xs font-bold">
                <span>
                  {shipping && shippingChoice
                    ? isEN ? "Total incl. shipping" : "Total termasuk ongkir"
                    : isEN ? "Total after voucher" : "Total setelah voucher"}
                </span>
                <span>
                  {formatIdNumber(
                    computeSubtotal(items).total - (voucher?.discount ?? 0) + (shipping && shippingChoice ? shippingChoice.rate.cost : 0)
                  )}
                </span>
              </div>
            )}
            {(orderError ?? storeBlock) && (
              <p className="text-[11px] font-medium text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg px-2.5 py-1.5">
                {orderError ?? storeBlock}
              </p>
            )}
            <label className="flex items-start gap-2 text-[10.5px] leading-relaxed opacity-80 cursor-pointer">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => {
                  setPrivacyConsent(e.target.checked);
                  if (e.target.checked) setOrderError(null);
                }}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer"
                required
              />
              <span>
                {isEN
                  ? `I agree that my name, phone and address are sent to ${brandName || "the store"} to process this order. The store is run by its seller; Webjoz only provides the platform. `
                  : `Saya setuju nama, telepon, dan alamat saya dikirim ke ${brandName || "toko ini"} untuk memproses pesanan. Toko ini dijalankan oleh penjual; Webjoz hanya menyediakan platform. `}
                <a
                  href={`${SITE_URL}${isEN ? "/en/privacy-policy" : "/privacy-policy"}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  {isEN ? "Privacy Policy" : "Kebijakan Privasi"}
                </a>
              </span>
            </label>
            <button
              type="submit"
              disabled={leadLoading || !!storeBlock}
              className="w-full min-h-10 py-2.5 font-bold flex items-center justify-center gap-2 cursor-pointer transition-all hover:brightness-110 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed text-xs uppercase tracking-wider"
              style={{
                background: primaryColor,
                color: primaryFg,
                borderRadius: "0.75rem",
                border: "none",
              }}
            >
              {leadLoading ? (
                <span className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "#fff" }} />
              ) : (
                <MessageSquare className="w-4 h-4" />
              )}
              <span>{leadLoading ? (isEN ? "Sending..." : "Mengirim...") : !isWaEmpty ? (isEN ? "Continue via WhatsApp" : "Lanjut via WhatsApp") : (isEN ? "Send Order" : "Kirim Pesanan")}</span>
            </button>
          </div>
        </form>
      ) : (
        /* Regular Cart Items Screen */
        <>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{ borderBottom: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 8%, transparent)" }}
          >
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" style={{ color: "var(--dt-primary, var(--primary))" }} />
              <span className="font-semibold text-sm">{isEN ? "Cart" : "Keranjang"}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                style={{
                  background: "color-mix(in srgb, var(--dt-primary, var(--primary)) 15%, transparent)",
                  color: "var(--dt-primary, var(--primary))",
                }}
              >
                {totalQty}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="text-[10px] font-medium cursor-pointer transition-colors hover:opacity-70"
                  style={{ color: "var(--dt-text, #1e293b)" }}
                >
                  {isEN ? "Clear all" : "Hapus semua"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full cursor-pointer transition-colors hover:opacity-70"
                aria-label={isEN ? "Close cart" : "Tutup keranjang"}
                style={{ color: "var(--dt-text, #1e293b)" }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Items */}
          <div className="flex-1 min-h-24 overflow-y-auto px-4 py-2 space-y-1">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <ShoppingCart className="w-8 h-8 opacity-20" />
                <p className="text-xs opacity-50">{isEN ? "Your cart is empty" : "Keranjang masih kosong"}</p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight truncate">{item.name}</p>
                    <p className="text-[11px] opacity-50 mt-0.5">{item.category}</p>
                    {item.selected_variants && item.selected_variants.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.selected_variants.map((v, vi) => (
                          <span
                            key={vi}
                            className="text-[9px] px-1.5 py-0.5 rounded font-medium"
                            style={{
                              background: "color-mix(in srgb, var(--dt-primary, var(--primary)) 10%, transparent)",
                              color: "var(--dt-primary, var(--primary))",
                            }}
                          >
                            {v.group_name}: {v.option_name}
                          </span>
                        ))}
                      </div>
                    )}
                    {(() => {
                      const displayLabel = item.price_display || item.price;
                      return displayLabel && !isPlaceholderPrice(displayLabel) ? (
                        <p className="text-[11px] font-semibold mt-0.5"
                          style={{ color: "var(--dt-primary, var(--primary))" }}
                        >
                          {displayLabel}
                        </p>
                      ) : null;
                    })()}
                    {(() => {
                      const hasNote = Boolean(item.note && item.note.trim());
                      const isOpen = noteOpen[item.id] || hasNote;
                      if (!isOpen) {
                        return (
                          <button
                            type="button"
                            onClick={() => setNoteOpen((p) => ({ ...p, [item.id]: true }))}
                            className="mt-1 inline-flex items-center gap-0.5 text-[9px] font-semibold cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
                            style={{ color: "var(--dt-primary, var(--primary))" }}
                          >
                            <Plus className="w-2.5 h-2.5" />
                            {isEN ? "Note" : "Catatan"}
                          </button>
                        );
                      }
                      return (
                        <input
                          type="text"
                          value={item.note ?? ""}
                          onChange={(e) => setItemNote(item.id, e.target.value)}
                          placeholder={isEN ? "Note (optional)" : "Catatan (opsional)"}
                          className="mt-1 w-full px-1.5 py-1 text-[10px] rounded border outline-none"
                          style={{
                            background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
                            borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
                            color: "var(--dt-text, #1e293b)",
                          }}
                        />
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => decrement(item.id)}
                      className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-all hover:opacity-70"
                      style={{
                        background: "color-mix(in srgb, var(--dt-primary, var(--primary)) 12%, transparent)",
                        color: "var(--dt-primary, var(--primary))",
                      }}
                      aria-label={isEN ? "Decrease" : "Kurangi"}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-4 text-center text-xs font-bold tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => increment(item.id)}
                      className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-all hover:opacity-70"
                      style={{
                        background: "color-mix(in srgb, var(--dt-primary, var(--primary)) 12%, transparent)",
                        color: "var(--dt-primary, var(--primary))",
                      }}
                      aria-label={isEN ? "Increase" : "Tambah"}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    className="p-1 cursor-pointer transition-colors hover:opacity-50"
                    style={{ color: "var(--dt-text, #1e293b)" }}
                    aria-label={isEN ? `Delete ${item.name}` : `Hapus ${item.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="px-4 py-3 min-h-0 overflow-y-auto space-y-2"
              style={{ borderTop: "1px solid color-mix(in srgb, var(--dt-text, #1e293b) 8%, transparent)" }}
            >
              {/* Subtotal row */}
              {(() => {
                const { total, hasCustomPricing } = computeSubtotal(items);
                if (total > 0) return (
                  <div className="flex items-baseline justify-between text-xs font-bold">
                    <span className="opacity-70">Subtotal</span>
                    <span style={{ color: "var(--dt-primary, var(--primary))" }}>
                      {formatIdNumber(total)}
                      {hasCustomPricing && <span className="font-normal opacity-60 ml-1 text-[10px]">{isEN ? "+other items" : "+item lainnya"}</span>}
                    </span>
                  </div>
                );
                return null;
              })()}
              <p className="text-[10px] text-center leading-relaxed opacity-50">
                {!isWaEmpty ? (isEN ? "The order is sent to WhatsApp for availability confirmation." : "Pesanan dikirim ke WhatsApp untuk konfirmasi ketersediaan.") : (isEN ? "The order will be sent to the business owner." : "Pesanan akan dikirim ke pemilik bisnis.")}
              </p>
              {paymentBlock()}
              {(orderError ?? storeBlock) && (
                <p className="text-[11px] font-medium text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg px-2.5 py-1.5">
                  {orderError ?? storeBlock}
                </p>
              )}
              <button
                type="button"
                onClick={() => handleCheckout()}
                disabled={leadLoading || !!storeBlock}
                className="w-full min-h-10 py-2.5 font-bold flex items-center justify-center gap-2 cursor-pointer transition-all hover:brightness-110 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background: !isWaEmpty ? "#25D366" : primaryColor,
                  color: !isWaEmpty ? "#fff" : primaryFg,
                  borderRadius: "0.75rem",
                  border: "none",
                }}
              >
                {leadLoading ? (
                  <span className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "#fff" }} />
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
                <span className="text-sm">{leadLoading ? (isEN ? "Sending..." : "Mengirim...") : !isWaEmpty ? (isEN ? "Order via WhatsApp" : "Pesan via WhatsApp") : (isEN ? "Send Order" : "Kirim Pesanan")}</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
    </>
  );
}
