import React from "react";
import { PreviewEditProvider } from "./editor-chrome-context";

/** Penanda kecil di preview wizard untuk section berisi data contoh. */
export default function PreviewExampleLabel({ content, language, children }: { content: unknown; language?: string; children: React.ReactNode }) {
  const flags = content as { _preview_example?: boolean; _preview_partial?: boolean } | undefined;
  if (flags?._preview_example !== true) return <>{children}</>;
  const isEN = language?.toLowerCase().startsWith("en");
  const label = flags._preview_partial
    ? isEN ? "Some are samples, not published" : "Sebagian contoh, tidak tayang"
    : isEN ? "Sample content, not published" : "Contoh, belum tayang";
  return (
    <div style={{ position: "relative" }}>
      <p
        className="pointer-events-none absolute right-4 top-4 z-10 rounded-full border px-3 py-1 text-[11px] font-semibold"
        style={{ background: "var(--dt-surface)", color: "var(--dt-text-muted)", borderColor: "color-mix(in srgb, var(--dt-text) 15%, transparent)" }}
      >
        {label}
      </p>
      {/* Contoh hanya untuk dilihat: editannya tidak akan ikut terbit. */}
      <PreviewEditProvider value={null}>{children}</PreviewEditProvider>
    </div>
  );
}
