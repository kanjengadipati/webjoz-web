"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { useSiteCommerce } from "@/lib/use-site-commerce";
import { siteNavItems } from "@/lib/site-navigation";
import { getSiteDashboardUrl } from "@/lib/sqids";
import { cn } from "@/lib/utils";

const PILL =
  "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0 whitespace-nowrap select-none border border-border bg-muted/80 hover:bg-muted text-slate-700 dark:text-slate-300 cursor-pointer";

/** Navigation inside the fullscreen editor: the pages a seller needs while
 *  editing, the rest behind "More". SEO is left out because the editor has its
 *  own SEO form. */
export function SiteEditorNav({ siteId, placement }: { siteId: number; placement: "up" | "down" }) {
  const { t, locale } = useI18n();
  const commerce = useSiteCommerce(siteId);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    // Clicks inside the preview iframe don't reach this document; blur does.
    const onBlur = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, [open]);

  const items = siteNavItems(commerce, "").filter((i) => i.href !== "" && i.href !== "/seo");
  const sells = items.some((i) => i.href === "/katalog");
  const primaryHrefs: string[] = sells
    ? ["/katalog", "/orders"]
    : items.some((i) => i.href === "/portfolio")
      ? ["/portfolio", "/leads"]
      : ["/blog"];
  const primary = items.filter((i) => primaryHrefs.includes(i.href));
  const more = items.filter((i) => !primaryHrefs.includes(i.href));

  return (
    <nav className="flex items-center gap-1.5" aria-label={locale === "en" ? "Site pages" : "Halaman website"}>
      {primary.map(({ href, labelKey, icon: Icon }) => (
        <Link key={href} href={getSiteDashboardUrl(siteId, href)} className={PILL}>
          <Icon className="w-3.5 h-3.5 shrink-0" />
          {t(labelKey)}
        </Link>
      ))}
      <div ref={boxRef} className="relative">
        <button type="button" className={PILL} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />
          {locale === "en" ? "More" : "Lainnya"}
        </button>
        {open && (
          <div
            className={cn(
              "absolute z-50 min-w-48 rounded-xl border border-border bg-background p-1 shadow-xl",
              // The mobile bar opens downward and near the right edge of the screen.
              placement === "up" ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2"
            )}
          >
            {more.map(({ href, labelKey, icon: Icon }) => (
              <Link
                key={href}
                href={getSiteDashboardUrl(siteId, href)}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <Icon className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                {t(labelKey)}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
