"use client";
import React, { useState } from "react";
import { createPortal } from "react-dom";

const FIELD = "w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/50";

/** Form singkat untuk testimoni asli dari preview wizard. */
export default function AddTestimonialDialog({ isEN, onClose, onSubmit }: {
  isEN: boolean;
  onClose: () => void;
  onSubmit: (input: { name: string; quote: string; role: string }) => void;
}) {
  const [name, setName] = useState("");
  const [quote, setQuote] = useState("");
  const [role, setRole] = useState("");
  const valid = !!name.trim() && !!quote.trim();

  // Portal ke body: di mobile, panel bawah wizard menutupi dialog yang ada di dalam kanvas.
  // Hanya dirender setelah diklik, jadi document selalu ada.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 sm:items-center"
      onClick={onClose}
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-testimonial-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit({ name, quote, role }); }}
        className="w-full max-w-sm space-y-3 rounded-2xl border border-white/10 bg-slate-900 p-5 text-left shadow-2xl"
      >
        <h2 id="add-testimonial-title" className="text-base font-bold text-white">
          {isEN ? "Add a real testimonial" : "Tambah testimoni asli"}
        </h2>
        <p className="text-xs text-white/60">
          {isEN ? "Use words your customer really said. The samples will be removed." : "Isi dengan ucapan pelanggan yang benar-benar ada. Contoh akan dihapus."}
        </p>
        <input autoFocus className={FIELD} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} aria-label={isEN ? "Customer name" : "Nama pelanggan"} placeholder={isEN ? "Customer name" : "Nama pelanggan"} />
        <textarea className={FIELD} rows={3} maxLength={400} value={quote} onChange={(e) => setQuote(e.target.value)} aria-label={isEN ? "What they said" : "Komentar pelanggan"} placeholder={isEN ? "What they said" : "Komentar pelanggan"} />
        <input className={FIELD} maxLength={80} value={role} onChange={(e) => setRole(e.target.value)} aria-label={isEN ? "Role or city (optional)" : "Pekerjaan atau kota (opsional)"} placeholder={isEN ? "Role or city (optional)" : "Pekerjaan atau kota (opsional)"} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-white/70">
            {isEN ? "Cancel" : "Batal"}
          </button>
          <button type="submit" disabled={!valid} className="cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-900 disabled:cursor-not-allowed disabled:opacity-40">
            {isEN ? "Add" : "Tambahkan"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
