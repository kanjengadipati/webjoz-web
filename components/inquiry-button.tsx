"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, Send, X } from "lucide-react";

export type InquiryMode = "chat" | "lead";

export interface InquirySeller {
  waPhone: string;
  brandName?: string;
  onSubmitLead?: (data: { name: string; email: string; phone: string; message: string; type?: string; privacy_consent?: boolean }) => Promise<string | void>;
}

const waNumber = (raw: string) => {
  const digits = (raw || "").replace(/\D/g, "");
  const n = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return n.length >= 8 ? n : "";
};

export function inquiryLabel(mode: InquiryMode, seller: InquirySeller, isEN: boolean, kind: "cart" | "booking" | "inquiry") {
  if (kind === "inquiry") return isEN ? "Consult" : "Konsultasi";
  if (kind === "booking") return isEN ? "Check availability" : "Cek ketersediaan";
  if (mode === "chat" && waNumber(seller.waPhone)) return isEN ? "Ask on WA" : "Tanya via WA";
  return isEN ? "I'm interested" : "Saya tertarik";
}

/** Pengganti "Tambah ke keranjang": chat WhatsApp, atau formulir yang masuk ke Leads. */
export function InquiryButton({ mode, seller, itemName, price, isEN, kind, className, style }: {
  mode: InquiryMode;
  seller: InquirySeller;
  itemName: string;
  price?: string | null;
  isEN: boolean;
  kind: "cart" | "booking" | "inquiry";
  className?: string;
  style?: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const phone = waNumber(seller.waPhone);
  // Tanpa nomor WA, chat jatuh ke formulir agar tombolnya tidak mati.
  const chat = mode === "chat" && !!phone;
  const label = inquiryLabel(mode, seller, isEN, kind);
  const cls = `inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-11 sm:min-h-0 px-4 cursor-pointer ${className ?? ""}`;
  const about = `${itemName}${price ? ` (${price})` : ""}`;

  if (chat) {
    const text = isEN ? `Hello, I'd like to ask about ${about}.` : `Halo, saya mau tanya tentang ${about}.`;
    return (
      <a href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </a>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cls} style={style}>
        <Send className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
      {open && createPortal(<InquiryForm seller={seller} about={about} isEN={isEN} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function InquiryForm({ seller, about, isEN, onClose }: { seller: InquirySeller; about: string; isEN: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const field = "w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !phone.trim() || !consent) return;
    setState("sending");
    setError("");
    try {
      await seller.onSubmitLead?.({
        name: name.trim(),
        email: "",
        phone: phone.trim(),
        message: `${isEN ? "Interested in" : "Tertarik dengan"}: ${about}${note.trim() ? `\n${note.trim()}` : ""}`,
        type: "inquiry",
        privacy_consent: consent,
      });
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : isEN ? "Failed to send." : "Gagal mengirim.");
      setState("idle");
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={about} className="fixed inset-0 z-[600] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 text-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-bold">{about}</p>
          <button type="button" onClick={onClose} aria-label={isEN ? "Close" : "Tutup"} className="cursor-pointer"><X className="size-4" /></button>
        </div>
        {state === "sent" ? (
          <p className="text-sm">{isEN ? "Sent. The seller will contact you." : "Terkirim. Penjual akan menghubungi Anda."}</p>
        ) : (
          <>
            <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} placeholder={isEN ? "Your name" : "Nama Anda"} className={field} />
            <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={isEN ? "WhatsApp number" : "Nomor WhatsApp"} className={field} />
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={isEN ? "Note (optional)" : "Catatan (opsional)"} className={`${field} resize-none`} />
            <label className="flex items-start gap-2 text-xs text-slate-600">
              <input required type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
              {isEN ? "I agree my details are used to contact me." : "Saya setuju data saya dipakai untuk dihubungi."}
            </label>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button type="submit" disabled={state === "sending"} className="w-full cursor-pointer rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white disabled:opacity-60">
              {state === "sending" ? (isEN ? "Sending..." : "Mengirim...") : isEN ? "Send" : "Kirim"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
