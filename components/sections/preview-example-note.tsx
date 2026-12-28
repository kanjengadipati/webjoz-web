"use client";
import React from "react";

/** Label di pratinjau wizard untuk section yang isinya masih contoh. */
export function PreviewExampleNote({ show, language, children }: { show: boolean; language?: string; children: React.ReactNode }) {
  if (!show) return <>{children}</>;
  const isEN = language === "en";
  return (
    <div style={{ position: "relative" }}>
      <p className="pointer-events-none absolute right-4 top-4 z-10 max-w-[70%] rounded-full border bg-white px-3 py-1 text-[11px] font-semibold text-slate-700">
        {isEN ? "Sample: replace it before publishing" : "Contoh: ganti sebelum dipublikasikan"}
      </p>
      {children}
    </div>
  );
}
