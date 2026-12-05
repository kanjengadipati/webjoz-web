import { request } from "./client";

export interface StockPhotoCredit {
  name: string;
  url: string;
}

export interface StockPhoto {
  url: string;
  thumb_url: string;
  credit: StockPhotoCredit;
  download_location?: string;
}

export type StockPhotoOrientation = "landscape" | "portrait" | "squarish";

export interface FetchStockPhotosParams {
  site_id?: string;
  section?: string;
  field?: string;
  query?: string;
  orientation?: StockPhotoOrientation;
  exclude?: string[];
  limit?: number;
  page?: number;
}

export interface FetchStockPhotosResponse {
  photos: StockPhoto[];
  fallback?: boolean;
}

/**
 * Fetch relevant stock photos from the backend Unsplash endpoint.
 * Falls back gracefully (returns fallback: true) on timeout, network error, or unconfigured backend.
 */
export async function fetchStockPhotos(
  params: FetchStockPhotosParams,
  timeoutMs = 4000
): Promise<FetchStockPhotosResponse> {
  if (!params.site_id) {
    return { photos: [], fallback: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await request<FetchStockPhotosResponse>("/ai/stock-photos", {
      method: "POST",
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    const data = res?.data;
    if (!data || !Array.isArray(data.photos) || data.photos.length === 0) {
      return { photos: [], fallback: true };
    }
    return data;
  } catch {
    return { photos: [], fallback: true };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fire-and-forget Unsplash download tracking when a user selects a stock photo.
 */
export function trackStockPhoto(downloadLocation?: string): void {
  if (!downloadLocation) return;
  void request("/ai/stock-photos/track", {
    method: "POST",
    body: JSON.stringify({ download_location: downloadLocation }),
  }).catch(() => {
    // Non-blocking: tracking failure should never interrupt editing
  });
}
