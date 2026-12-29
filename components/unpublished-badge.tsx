"use client";

import { useI18n } from "@/lib/i18n/context";

/** Tanda bahwa draf berbeda dari versi yang dilihat pengunjung. */
export function UnpublishedBadge({ className = "" }: { className?: string }) {
  const { locale } = useI18n();
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      {locale === "en" ? "Unpublished changes" : "Ada perubahan belum terbit"}
    </span>
  );
}
