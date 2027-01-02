import { Briefcase, Code, FileText, Globe, Inbox, LayoutDashboard, SearchIcon, Settings, ShoppingBag, Star, Store, Utensils, Receipt, User, type LucideIcon } from "lucide-react";
import type { SiteFeatures } from "@/lib/use-site-commerce";

export type SiteNavGroup = "website" | "store" | "content";

export interface SiteNavItem {
  href: "" | "/katalog" | "/orders" | "/leads" | "/store" | "/blog" | "/portfolio" | "/integrations" | "/testimonials" | "/seo" | "/domain" | "/settings";
  labelKey: string;
  icon: LucideIcon;
  group: SiteNavGroup;
}

const COMMERCE_PAGES = ["/katalog", "/orders", "/store"];

/** Pages of one site. Store pages only show for sites that sell something, or
 *  when the seller is already standing on one. */
export function siteNavItems(features: SiteFeatures | null, current: string): SiteNavItem[] {
  const commerce = features?.commerce;
  const mode = features?.salesMode;
  // Di Katalog, mode selain keranjang yang sudah diketahui menyembunyikan menu toko.
  const sells = mode === "store" || (COMMERCE_PAGES.includes(current) && (current !== "/katalog" || !mode));
  const hasList = sells || current === "/katalog" || commerce === "catalog" || commerce === "menu";
  const isMenu = commerce === "menu";
  const items: SiteNavItem[] = [
    { href: "", labelKey: "dashboard.sites.linkEditor", icon: LayoutDashboard, group: "website" },
    { href: "/katalog", labelKey: isMenu ? "dashboard.sites.linkMenu" : "dashboard.sites.linkCatalog", icon: isMenu ? Utensils : ShoppingBag, group: "store" },
    { href: "/orders", labelKey: "dashboard.sites.linkOrders", icon: Receipt, group: "store" },
    { href: "/store", labelKey: "dashboard.sites.linkStore", icon: Store, group: "store" },
    { href: "/portfolio", labelKey: "dashboard.sites.linkPortfolio", icon: User, group: "content" },
    { href: "/blog", labelKey: "dashboard.sites.linkBlog", icon: FileText, group: "content" },
    { href: "/testimonials", labelKey: "dashboard.sites.linkTestimonials", icon: Star, group: "content" },
    { href: "/leads", labelKey: "dashboard.sites.linkLeads", icon: Inbox, group: "website" },
    { href: "/seo", labelKey: "dashboard.sites.linkSeo", icon: SearchIcon, group: "website" },
    { href: "/domain", labelKey: "dashboard.sites.linkDomain", icon: Globe, group: "website" },
    { href: "/integrations", labelKey: "dashboard.sites.linkIntegrations", icon: Code, group: "website" },
    { href: "/settings", labelKey: "dashboard.sites.linkSettings", icon: Settings, group: "website" },
  ];
  const isPortfolio = features?.portfolio || current === "/portfolio";
  return items.filter((item) => (item.group !== "store" || (item.href === "/katalog" ? hasList : sells)) && (item.href !== "/portfolio" || isPortfolio));
}

/** Which pages get their own button in the editor; the rest go under "More". */
export function editorPrimaryHrefs(features: SiteFeatures | null): string[] {
  if (features?.salesMode === "store") return ["/katalog", "/orders"];
  if (features?.portfolio) return ["/portfolio", "/leads"];
  if (features && features.commerce !== "none") return ["/katalog", "/leads"];
  return ["/blog"];
}
