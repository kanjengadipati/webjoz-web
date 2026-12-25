"use client";

import { useEffect, useState } from "react";
import {
  fetchShippingRates,
  searchDestinations,
  type ShippingChoice,
  type ShippingDestination,
  type ShippingRate,
} from "@/lib/shipping";
import { formatIdNumber } from "@/lib/utils";

const FIELD: React.CSSProperties = {
  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
  color: "var(--dt-text, #1e293b)",
};

/** Destination search and courier choice inside the checkout form. */
export function CheckoutShipping({
  siteId,
  items,
  isEN,
  value,
  onChange,
}: {
  siteId: number;
  items: { id: string; qty: number }[];
  isEN: boolean;
  value: ShippingChoice | null;
  onChange: (choice: ShippingChoice | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShippingDestination[]>([]);
  const [destination, setDestination] = useState<ShippingDestination | null>(value?.destination ?? null);
  const [rates, setRates] = useState<ShippingRate[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  // Debounced area search.
  useEffect(() => {
    const q = query.trim();
    if (destination || q.length < 3) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      searchDestinations(siteId, q, ctrl.signal)
        .then((r) => {
          setResults(r ?? []);
          setFailed(false);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setFailed(true);
        });
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [siteId, query, destination]);

  const cartKey = items.map((i) => `${i.id}:${i.qty}`).join("|");
  useEffect(() => {
    onChange(null);
    setRates(null);
    if (!destination) return;
    const ctrl = new AbortController();
    setBusy(true);
    setFailed(false);
    fetchShippingRates(siteId, destination.id, items, ctrl.signal)
      .then((r) => setRates(r.rates ?? []))
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
    // Re-quote only when the destination or the cart contents change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, destination, cartKey]);

  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-bold uppercase tracking-wide opacity-75">
        {isEN ? "Shipping destination" : "Tujuan pengiriman"}
      </label>
      {destination ? (
        <div className="flex items-start justify-between gap-2 text-xs">
          <span>{destination.label}</span>
          <button
            type="button"
            className="shrink-0 underline cursor-pointer"
            onClick={() => {
              setDestination(null);
              setQuery("");
            }}
          >
            {isEN ? "Change" : "Ganti"}
          </button>
        </div>
      ) : (
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Enter here must not submit the order form.
            if (e.key === "Enter") e.preventDefault();
          }}
          placeholder={isEN ? "Type district or postal code" : "Ketik kecamatan atau kode pos"}
          className="w-full px-3 py-2 text-xs rounded-lg border outline-none"
          style={FIELD}
        />
      )}
      {results.length > 0 && (
        <ul className="max-h-32 overflow-y-auto rounded-lg border text-xs" style={FIELD}>
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="w-full px-3 py-1.5 text-left cursor-pointer hover:bg-black/5"
                onClick={() => {
                  setDestination(r);
                  setResults([]);
                }}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {busy && <p className="text-[11px] opacity-60">{isEN ? "Checking rates..." : "Mengecek ongkir..."}</p>}
      {destination && rates && rates.length > 0 && (
        <div className="max-h-40 overflow-y-auto space-y-1">
          {rates.map((r) => (
            <label key={`${r.courier}-${r.service}`} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer" style={FIELD}>
              <input
                type="radio"
                name="shipping-rate"
                checked={value?.rate.courier === r.courier && value?.rate.service === r.service}
                onChange={() => onChange({ destination, rate: r })}
              />
              <span className="flex-1">
                {r.courier.toUpperCase()} {r.service}
                {r.etd && <span className="opacity-60"> · {r.etd}</span>}
              </span>
              <span className="font-semibold">{formatIdNumber(r.cost)}</span>
            </label>
          ))}
        </div>
      )}
      {(failed || (destination && rates?.length === 0)) && (
        <p className="text-[11px] opacity-70">
          {isEN
            ? "Rates are unavailable right now. You can still order; the seller will confirm the shipping fee."
            : "Tarif belum bisa dicek. Pesanan tetap bisa dikirim, ongkir akan dikonfirmasi penjual."}
        </p>
      )}
    </div>
  );
}
