"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/context";
import { encodeSiteId } from "@/lib/sqids";
import { useSiteCommerce } from "@/lib/use-site-commerce";
import { siteNavItems } from "@/lib/site-navigation";

interface SiteSubNavProps {
  siteId: number | string;
  compact?: boolean;
  /** Optional overrides. When both are undefined the nav asks the site itself
   *  (see useSiteCommerce): Katalog/Menu, Orders and Store settings only show for
   *  sites that actually sell something. */
  hasCatalog?: boolean;
  hasMenu?: boolean;
  className?: string;
}

export function SiteSubNav({ siteId, compact, hasCatalog, hasMenu, className = "" }: SiteSubNavProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const encodedId = encodeSiteId(siteId);
  const current = pathname.replace(`/dashboard/sites/${encodedId}`, "").replace(`/dashboard/sites/${siteId}`, "") || "";

  const overridden = hasCatalog !== undefined || hasMenu !== undefined;
  const detected = useSiteCommerce(siteId, !overridden);
  const isMenu = overridden ? !!hasMenu : detected?.commerce === "menu";
  const sells = overridden ? !!(hasCatalog || hasMenu) : detected?.commerce === "catalog" || detected?.commerce === "menu";
  const commerce = sells ? (isMenu ? "menu" : "catalog") : "none";
  const allTabs = siteNavItems(
    { commerce, portfolio: !!detected?.portfolio, purpose: detected?.purpose ?? "", takesOrders: !!detected?.takesOrders },
    current,
  );

  return (
    <nav className={`flex gap-1.5 overflow-x-auto no-scrollbar ${compact ? "" : "border-b border-border pb-3 mb-6 lg:hidden"} ${className}`}>
      {allTabs.map(({ href, labelKey, icon: Icon }) => {
        const isActive = href === ""
          ? current === ""
          : current === href;
        return (
          <Link
            key={href}
            href={`/dashboard/sites/${encodedId}${href}`}
            className={`
              group relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0
              transition-all duration-200 whitespace-nowrap select-none outline-none
              ${isActive
                ? "bg-primary text-primary-foreground shadow-sm scale-[1.02]"
                : "bg-muted/80 hover:bg-muted border border-border text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:scale-[1.02] active:scale-[0.98] shadow-xs"
              }
            `}
          >
            {Icon && (
              <Icon className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${isActive ? "opacity-95" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"}`} />
            )}
            {t(labelKey)}
            {isActive && (
              <span className="absolute inset-0 rounded-full ring-1 ring-primary/40 pointer-events-none" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
