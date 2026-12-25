import { API_BASE_URL } from "@/lib/config";

export interface ShippingDestination {
  id: number;
  label: string;
}

export interface ShippingRate {
  courier: string;
  courier_name: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
}

/** The buyer's pick. The server looks up the price again from these ids. */
export interface ShippingChoice {
  destination: ShippingDestination;
  rate: ShippingRate;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, init);
  const body = await res.json();
  if (!res.ok) throw new Error(body?.message || "shipping lookup failed");
  return body.data as T;
}

/** True when this store prices shipping automatically. Failures mean manual. */
export async function fetchShippingEnabled(siteId: number): Promise<boolean> {
  try {
    return (await call<{ enabled: boolean }>(`/public/sites/${siteId}/shipping`)).enabled === true;
  } catch {
    return false;
  }
}

export function searchDestinations(siteId: number, query: string, signal?: AbortSignal) {
  return call<ShippingDestination[]>(`/public/sites/${siteId}/shipping/destinations?q=${encodeURIComponent(query)}`, { signal });
}

export function fetchShippingRates(siteId: number, destinationId: number, items: unknown[], signal?: AbortSignal) {
  return call<{ weight_grams: number; rates: ShippingRate[] }>(`/public/sites/${siteId}/shipping/rates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ destination_id: destinationId, items }),
    signal,
  });
}
