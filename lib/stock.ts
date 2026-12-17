import { API_BASE_URL } from "@/lib/config";

/** item id -> remaining quantity. Items without an entry have unlimited stock. */
export type StockMap = Record<string, number>;

/** Public stock levels for the storefront. Failures return {} (treat as unlimited). */
export async function fetchPublicStock(siteId: number | string): Promise<StockMap> {
  try {
    const res = await fetch(`${API_BASE_URL}/public/sites/${siteId}/stock`);
    if (!res.ok) return {};
    const body = await res.json();
    const data = body?.data;
    return data && typeof data === "object" && !Array.isArray(data) ? (data as StockMap) : {};
  } catch {
    return {};
  }
}

/** At or below this many units the storefront shows "Sisa N". Keep in sync with the API's low-stock alert. */
export const LOW_STOCK_THRESHOLD = 5;

/** Stock key of one variant option. Must match inventory.VariantKey in the API. */
export function variantStockKey(itemId: string, groupId: string, optionId: string): string {
  return `${itemId}:${groupId}:${optionId}`;
}

/** Marks options whose tracked quantity is 0 as sold out. Returns the same array when nothing changes. */
function applyOptionStock(groups: any[], itemId: string, stock: StockMap): any[] {
  let changed = false;
  const next = groups.map((g: any) => {
    if (!g || !Array.isArray(g.options)) return g;
    let optChanged = false;
    const options = g.options.map((o: any) => {
      const key = variantStockKey(itemId, String(g.id ?? ""), String(o?.id ?? ""));
      if (key in stock && stock[key] <= 0 && o.is_available !== false) {
        optChanged = true;
        return { ...o, is_available: false };
      }
      return o;
    });
    if (!optChanged) return g;
    changed = true;
    return { ...g, options };
  });
  return changed ? next : groups;
}

/**
 * Marks items with a tracked quantity of 0 as sold out (is_available=false) so
 * every existing template disables them, and low (1..5) quantities with
 * stock_left so cards can show "Sisa N". Returns the same object when nothing
 * changes, so memoised children are not invalidated.
 */
export function applyStockToContent<T>(content: T, stock: StockMap): T {
  if (!content || typeof content !== "object" || Object.keys(stock).length === 0) return content;
  const root = content as Record<string, any>;
  let next: Record<string, any> | null = null;

  for (const sectionKey of ["menu", "catalog"]) {
    const section = root[sectionKey];
    const cats = section?.categories;
    if (!Array.isArray(cats)) continue;

    let catsChanged = false;
    const newCats = cats.map((cat: any) => {
      if (!Array.isArray(cat?.items)) return cat;
      let itemsChanged = false;
      const newItems = cat.items.map((item: any) => {
        const id = item?.id;
        if (typeof id === "string" && Array.isArray(item?.variant_groups)) {
          const groups = applyOptionStock(item.variant_groups, id, stock);
          if (groups !== item.variant_groups) {
            itemsChanged = true;
            item = { ...item, variant_groups: groups };
          }
        }
        if (typeof id === "string" && id in stock) {
          const qty = stock[id];
          if (qty <= 0 && item.is_available !== false) {
            itemsChanged = true;
            return { ...item, is_available: false };
          }
          if (qty > 0 && qty <= LOW_STOCK_THRESHOLD && item.stock_left !== qty) {
            itemsChanged = true;
            return { ...item, stock_left: qty };
          }
        }
        return item;
      });
      if (!itemsChanged) return cat;
      catsChanged = true;
      return { ...cat, items: newItems };
    });

    if (catsChanged) {
      next = next ?? { ...root };
      next[sectionKey] = { ...section, categories: newCats };
    }
  }
  return (next ?? root) as T;
}

/** Seller-configured rules the storefront shows before checkout. */
export interface PublicStoreRules {
  accepting_orders: boolean;
  closed_message: string;
  min_order_amount: number;
}

/** Public store rules. Fails open (store open, no minimum): the API enforces them anyway. */
export async function fetchPublicStoreSettings(siteId: number | string): Promise<PublicStoreRules | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/public/sites/${siteId}/store-settings`);
    if (!res.ok) return null;
    const d = (await res.json())?.data;
    if (!d || typeof d !== "object") return null;
    return {
      accepting_orders: d.accepting_orders !== false,
      closed_message: typeof d.closed_message === "string" ? d.closed_message : "",
      min_order_amount: typeof d.min_order_amount === "number" ? d.min_order_amount : 0,
    };
  } catch {
    return null;
  }
}
