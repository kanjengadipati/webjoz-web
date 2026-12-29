import React from "react";

/** Penanda kecil di preview wizard untuk section berisi data contoh. */
export default function PreviewExampleLabel({ content, language, children }: { content: unknown; language?: string; children: React.ReactNode }) {
  if ((content as { _preview_example?: boolean } | undefined)?._preview_example !== true) return <>{children}</>;
  return (
    <div style={{ position: "relative" }}>
      <p
        className="pointer-events-none absolute right-4 top-4 z-10 rounded-full border px-3 py-1 text-[11px] font-semibold"
        style={{ background: "var(--dt-surface)", color: "var(--dt-text-muted)", borderColor: "color-mix(in srgb, var(--dt-text) 15%, transparent)" }}
      >
        {language?.toLowerCase().startsWith("en") ? "Sample content, not published" : "Contoh, belum tayang"}
      </p>
      {children}
    </div>
  );
}
