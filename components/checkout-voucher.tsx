"use client";

import { useEffect, useState } from "react";
import { validateVoucher, type AppliedVoucher } from "@/lib/checkout-voucher";
import { formatIdNumber } from "@/lib/utils";

const FIELD: React.CSSProperties = {
  background: "color-mix(in srgb, var(--dt-bg, #fff) 97%, var(--dt-text, #1e293b) 3%)",
  borderColor: "color-mix(in srgb, var(--dt-text, #1e293b) 15%, transparent)",
  color: "var(--dt-text, #1e293b)",
};

/** Voucher code field inside the checkout form. */
export function CheckoutVoucher({
  siteId,
  subtotal,
  isEN,
  value,
  onChange,
}: {
  siteId: number;
  subtotal: number;
  isEN: boolean;
  value: AppliedVoucher | null;
  onChange: (voucher: AppliedVoucher | null) => void;
}) {
  const [code, setCode] = useState(value?.code ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = async (input: string) => {
    if (!input.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await validateVoucher(siteId, input.trim(), subtotal);
      if (res.valid && res.code) {
        onChange({ code: res.code, discount: res.discount_amount });
      } else {
        onChange(null);
        setMessage(res.message);
      }
    } catch {
      onChange(null);
      setMessage(isEN ? "Couldn't check the code. Try again." : "Kode belum bisa dicek. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  // The discount depends on the subtotal, so re-check when the cart changes.
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => void apply(value.code), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-bold uppercase tracking-wide opacity-75">{isEN ? "Voucher code" : "Kode voucher"}</label>
      {value ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span>
            <b>{value.code}</b> · -{formatIdNumber(value.discount)}
          </span>
          <button type="button" className="shrink-0 underline cursor-pointer" onClick={() => { onChange(null); setCode(""); }}>
            {isEN ? "Remove" : "Hapus"}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={code}
            maxLength={50}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              // Enter applies the code instead of submitting the order.
              if (e.key === "Enter") {
                e.preventDefault();
                void apply(code);
              }
            }}
            className="min-w-0 flex-1 px-3 py-2 text-xs rounded-lg border outline-none"
            style={FIELD}
          />
          <button type="button" disabled={busy || !code.trim()} onClick={() => void apply(code)} className="shrink-0 px-3 text-xs font-bold rounded-lg border cursor-pointer disabled:opacity-50" style={FIELD}>
            {busy ? "..." : isEN ? "Apply" : "Pakai"}
          </button>
        </div>
      )}
      {message && <p className="text-[11px] text-red-600">{message}</p>}
    </div>
  );
}
