import {
  fetchStockPhotos,
  trackStockPhoto,
  type StockPhoto,
  type StockPhotoCredit,
  type StockPhotoOrientation,
} from "./api/stock-photos";
import { rememberAutoValue } from "./sample-content";

export interface LocalPoolEntry {
  url: string;
  credit: StockPhotoCredit;
}

const PHOTO_POOL_BY_ARCHETYPE: Record<string, LocalPoolEntry[]> = {
  food: [
    {
      url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Nathan Dumlao", url: "https://unsplash.com/@nate_dumlao" },
    },
    {
      url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Lily Banse", url: "https://unsplash.com/@lvnatikk" },
    },
    {
      url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Jason Leung", url: "https://unsplash.com/@ninjason" },
    },
    {
      url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Nathan Dumlao", url: "https://unsplash.com/@nate_dumlao" },
    },
  ],
  commerce: [
    {
      url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Clark Street Mercantile", url: "https://unsplash.com/@clarkstreetmercantile" },
    },
    {
      url: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Blake Wisz", url: "https://unsplash.com/@blakewisz" },
    },
    {
      url: "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Artem Beliaikin", url: "https://unsplash.com/@belart84" },
    },
  ],
  professional: [
    {
      url: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Nastuh Abootalebi", url: "https://unsplash.com/@sunday_digital" },
    },
    {
      url: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Campaign Creators", url: "https://unsplash.com/@campaign_creators" },
    },
    {
      url: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Cytonn Photography", url: "https://unsplash.com/@cytonn_photography" },
    },
    {
      url: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Austin Distel", url: "https://unsplash.com/@austindistel" },
    },
  ],
  health: [
    {
      url: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Martha Dominguez de Gouveia", url: "https://unsplash.com/@mdominguez" },
    },
    {
      url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Jazmin Quaynor", url: "https://unsplash.com/@jazminantoinette" },
    },
    {
      url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Lindsay Cash", url: "https://unsplash.com/@lindsaycash" },
    },
  ],
  hospitality: [
    {
      url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "R Architecture", url: "https://unsplash.com/@rarchitecture_melbourne" },
    },
    {
      url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Sean Oulashin", url: "https://unsplash.com/@oulashin" },
    },
  ],
  portfolio: [
    {
      url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Christopher Gower", url: "https://unsplash.com/@cgower" },
    },
    {
      url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Clément Hélardot", url: "https://unsplash.com/@clemhlrdt" },
    },
    {
      url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80",
      credit: { name: "Carlos Muza", url: "https://unsplash.com/@kmuza" },
    },
  ],
};

function getLocalPool(archetype?: string): LocalPoolEntry[] {
  const key = (archetype || "").toLowerCase();
  if (key.includes("food") || key.includes("culinary") || key.includes("fnb")) {
    return PHOTO_POOL_BY_ARCHETYPE.food;
  }
  if (key.includes("shop") || key.includes("commerce") || key.includes("retail")) {
    return PHOTO_POOL_BY_ARCHETYPE.commerce;
  }
  if (key.includes("health") || key.includes("beauty") || key.includes("wellness") || key.includes("clinic")) {
    return PHOTO_POOL_BY_ARCHETYPE.health;
  }
  if (key.includes("hospitality") || key.includes("travel") || key.includes("property")) {
    return PHOTO_POOL_BY_ARCHETYPE.hospitality;
  }
  if (key.includes("portfolio") || key.includes("creative") || key.includes("individual")) {
    return PHOTO_POOL_BY_ARCHETYPE.portfolio;
  }
  if (key.includes("service") || key.includes("agency") || key.includes("company") || key.includes("institution")) {
    return PHOTO_POOL_BY_ARCHETYPE.professional;
  }
  return [
    ...PHOTO_POOL_BY_ARCHETYPE.professional,
    ...PHOTO_POOL_BY_ARCHETYPE.food,
    ...PHOTO_POOL_BY_ARCHETYPE.commerce,
  ];
}

// Per-context queue and page state for anti-repeat random photo picking
const queueByContext = new Map<string, StockPhoto[]>();
const pageByContext = new Map<string, number>();
const usedUrlsByContext = new Map<string, Set<string>>();

export interface PickStockPhotoOptions {
  siteId?: string;
  archetype?: string;
  section?: string;
  field?: string;
  query?: string;
  orientation?: StockPhotoOrientation;
  currentUrl?: string;
}

export interface PickedStockPhoto {
  url: string;
  credit: StockPhotoCredit;
  fromFallback: boolean;
}

/**
 * Picks a non-repeating stock photo for the given context.
 * Prefetches from `/ai/stock-photos` when `siteId` is available,
 * and falls back gracefully to the archetype-grouped local pool.
 */
export async function pickStockPhoto(
  opts: PickStockPhotoOptions
): Promise<PickedStockPhoto> {
  const ctxKey = `${opts.siteId || "anon"}:${opts.archetype || "default"}:${opts.section || "general"}:${opts.orientation || "landscape"}`;
  const used = usedUrlsByContext.get(ctxKey) ?? new Set<string>();
  if (opts.currentUrl) used.add(opts.currentUrl);
  usedUrlsByContext.set(ctxKey, used);

  let queue = queueByContext.get(ctxKey) ?? [];
  queue = queue.filter((p) => p.url !== opts.currentUrl && !used.has(p.url));

  if (queue.length === 0 && opts.siteId) {
    const nextPage = (pageByContext.get(ctxKey) ?? 0) + 1;
    const res = await fetchStockPhotos({
      site_id: opts.siteId,
      section: opts.section,
      field: opts.field,
      query: opts.query,
      orientation: opts.orientation ?? "landscape",
      exclude: Array.from(used),
      limit: 8,
      page: nextPage,
    });

    if (!res.fallback && res.photos.length > 0) {
      pageByContext.set(ctxKey, nextPage);
      queue = res.photos.filter((p) => p.url !== opts.currentUrl && !used.has(p.url));
    }
  }

  if (queue.length > 0) {
    const [chosen, ...rest] = queue;
    queueByContext.set(ctxKey, rest);
    used.add(chosen.url);
    trackStockPhoto(chosen.download_location);
    rememberAutoValue(chosen.url);
    return {
      url: chosen.url,
      credit: chosen.credit,
      fromFallback: false,
    };
  }

  // Fallback to archetype-grouped local pool
  const pool = getLocalPool(opts.archetype);
  let available = pool.filter((p) => p.url !== opts.currentUrl && !used.has(p.url));
  if (available.length === 0) {
    // Reset used set for this context if all local pool items were exhausted
    used.clear();
    if (opts.currentUrl) used.add(opts.currentUrl);
    available = pool.filter((p) => p.url !== opts.currentUrl);
  }
  const chosen =
    available[Math.floor(Math.random() * available.length)] ?? pool[0];
  used.add(chosen.url);
  rememberAutoValue(chosen.url);

  return {
    url: chosen.url,
    credit: chosen.credit,
    fromFallback: true,
  };
}
