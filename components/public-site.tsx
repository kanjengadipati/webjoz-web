"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "@/lib/config";
import { ProductLinks } from "@/components/product-links";
import { applyStockToContent, fetchPublicStock, fetchPublicStoreSettings, type PublicStoreRules, type StockMap } from "@/lib/stock";
import { InquiryContext, OrderingContext, StoreRulesContext, ShippingContext, VoucherContext } from "@/components/cart";
import { fetchShippingEnabled } from "@/lib/shipping";
import { fetchVoucherEnabled } from "@/lib/checkout-voucher";
import type { PublicSiteInitial } from "@/lib/public-site-data";
import { Loader2, AlertCircle, ExternalLink } from "lucide-react";
import { ColorModeFloatingToggle } from "@/components/color-mode-floating-toggle";
import { getTemplate } from "@/lib/template-registry";
import { resolveSiteTheme } from "@/components/templates/helpers";
import SiteSuspended from "@/components/site-suspended";
import SiteLocked from "@/components/site-locked";

interface PublicSiteProps {
  subdomain?: string;
  host?: string;
  siteId?: number;
  previewToken?: string;
  /** Server-fetched payload so the first paint contains the real page. */
  initial?: PublicSiteInitial;
}

interface PlanExpiredPayload {
  site_name?: string;
  subdomain?: string;
  language?: string;
  expired_at?: string | null;
}

interface SiteLockedPayload {
  site_name?: string;
  subdomain?: string;
  language?: string;
}

const stripRegeneratedMarkers = (value: any): any => {
  if (typeof value === "string") {
    return value.replace(/\s*\(Regenerated\)/gi, "").replace(/\s{2,}/g, " ").trim();
  }
  if (Array.isArray(value)) {
    return value.map(stripRegeneratedMarkers);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, stripRegeneratedMarkers(item)])
    );
  }
  return value;
};

// Applies SEO meta, favicon, tracking codes, and the pageview hit once the
// site payload is available. Runs on the server-provided payload too, so the
// pageview is still tracked when the first render already has content.
async function applySiteEnhancements(data: any) {
  const siteInfo = data?.site;
  // Apply dynamic SEO meta from content
  const seo = data?.content?.seo;
  const siteName = siteInfo?.name || "";
  const subdomain = siteInfo?.subdomain || "";
  const templateId = data?.template_id || "";

  // Favicon — update all rel variants so browser picks it up reliably
  if (seo?.favicon_url) {
    const faviconUrl = seo.favicon_url;
    const isSvg = faviconUrl.startsWith("data:image/svg") || faviconUrl.endsWith(".svg");
    const isIco = faviconUrl.endsWith(".ico");
    const mimeType = isIco ? "image/x-icon" : isSvg ? "image/svg+xml" : "image/png";

    const relVariants = ["icon", "shortcut icon", "apple-touch-icon"];
    relVariants.forEach((rel) => {
      // Try to find existing link with this rel
      let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!link && rel === "icon") {
        // Also check rel~='icon' (e.g. "shortcut icon" contains "icon")
        link = document.querySelector("link[rel~='icon']:not([rel='shortcut icon'])") as HTMLLinkElement | null;
      }
      if (!link) {
        link = document.createElement("link");
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.type = mimeType;
      // Force cache-bust only for external HTTP URLs; NEVER append to data URIs (it corrupts base64)
      if (faviconUrl.startsWith("data:")) {
        link.href = faviconUrl;
      } else {
        const separator = faviconUrl.includes("?") ? "&" : "?";
        link.href = `${faviconUrl}${separator}_t=${Date.now()}`;
      }
    });
  }

  // Title
  if (seo?.title) {
    document.title = seo.title;
  } else if (siteName) {
    document.title = siteName;
  }

  // Meta description
  const desc = seo?.description || "";
  let metaDesc = document.querySelector('meta[name="description"]') as HTMLMetaElement;
  if (!metaDesc) {
    metaDesc = document.createElement("meta");
    metaDesc.name = "description";
    document.head.appendChild(metaDesc);
  }
  metaDesc.content = desc;

  // OG tags
  const setMeta = (prop: string, name: string, content: string) => {
    if (!content) return;
    let el = document.querySelector(`meta[${prop}="${name}"]`) as HTMLMetaElement;
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(prop, name);
      document.head.appendChild(el);
    }
    el.content = content;
  };
  setMeta("property", "og:title", seo?.title || siteName);
  setMeta("property", "og:description", desc);
  setMeta("property", "og:image", seo?.og_image_url || "");
  setMeta("property", "og:type", seo?.og_type || "website");
  setMeta("property", "og:locale", seo?.og_locale || "id_ID");
  setMeta("property", "og:site_name", seo?.og_site_name || siteName);
  setMeta("property", "og:url", window.location.href);

  setMeta("name", "twitter:card", seo?.twitter_card || "summary_large_image");
  setMeta("name", "twitter:title", seo?.title || siteName);
  setMeta("name", "twitter:description", desc);
  setMeta("name", "twitter:image", seo?.og_image_url || "");

  // Robots
  setMeta("name", "robots", seo?.robots || "index, follow");

  // Canonical
  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
  const canonicalPath = seo?.canonical_path || "/";
  if (canonical) {
    canonical.href = window.location.origin + canonicalPath;
  } else {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = window.location.origin + canonicalPath;
    document.head.appendChild(canonical);
  }

  // JSON-LD — already server-rendered in page.tsx; skip if present

  // Inject Google Search Console verification meta tag
  const trackingCodes = data?.tracking_codes;
  if (trackingCodes?.gsc_verification) {
    const gscMeta = 'meta[name="google-site-verification"]';
    let el = document.querySelector(gscMeta) as HTMLMetaElement;
    if (!el) {
      el = document.createElement("meta");
      el.name = "google-site-verification";
      document.head.appendChild(el);
    }
    el.content = trackingCodes.gsc_verification;
  }

  // Inject GA4  script
  if (trackingCodes?.ga4_id) {
    if (!document.querySelector(`script[src*="gtag/js?id=${trackingCodes.ga4_id}"]`)) {
      const gaScript = document.createElement("script");
      gaScript.async = true;
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${trackingCodes.ga4_id}`;
      document.head.appendChild(gaScript);
    }
    if (!window.hasOwnProperty("gtag")) {
      const inline = document.createElement("script");
      inline.textContent = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${trackingCodes.ga4_id}');
      `;
      document.head.appendChild(inline);
    }
  }

  // Inject Meta Pixel script
  if (trackingCodes?.meta_pixel_id) {
    if (!document.querySelector(`script[data-pixel-id="${trackingCodes.meta_pixel_id}"]`)) {
      const pixelScript = document.createElement("script");
      pixelScript.setAttribute("data-pixel-id", trackingCodes.meta_pixel_id);
      pixelScript.textContent = `
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${trackingCodes.meta_pixel_id}');
        fbq('track', 'PageView');
      `;
      document.head.appendChild(pixelScript);
    }
  }

  // Track pageview on success
  try {
    await fetch(`${API_BASE_URL}/public/pageview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site_id: data.site.id,
        path: window.location.pathname,
        referrer: document.referrer || "Direct",
      }),
    });
  } catch (pvErr) {
    console.warn("Failed to track pageview:", pvErr);
  }
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function PublicSite({ subdomain, host, siteId, previewToken, initial }: PublicSiteProps) {
  // When the server already fetched the payload there is nothing to wait for:
  // render the real page on the first paint instead of a loading screen.
  const [loading, setLoading] = useState(initial === undefined);
  const [error, setError] = useState<string | null>(
    initial?.kind === "error" ? initial.message : null
  );
  const [siteData, setSiteData] = useState<any>(() => {
    if (initial?.kind !== "ok") return null;
    return {
      ...initial.data,
      content: stripRegeneratedMarkers(initial.data.content),
    };
  });
  // Set when the API parks the site for an expired plan (410 ERR_PLAN_EXPIRED).
  const [suspended, setSuspended] = useState<PlanExpiredPayload | null>(
    initial?.kind === "suspended" ? initial.payload : null
  );
  // Set when the API parks the site for an admin policy lock (403 ERR_SITE_LOCKED).
  const [locked, setLocked] = useState<SiteLockedPayload | null>(
    initial?.kind === "locked" ? initial.payload : null
  );

  // Per-item stock (only items the seller tracks appear here).
  const [stockMap, setStockMap] = useState<StockMap>({});
  const stockSiteId = siteData?.site?.id;
  useEffect(() => {
    if (!stockSiteId) return;
    let cancelled = false;
    fetchPublicStock(stockSiteId).then((m) => {
      if (!cancelled) setStockMap(m);
    });
    return () => {
      cancelled = true;
    };
  }, [stockSiteId]);

  // Seller store rules (open/closed, minimum order).
  const [storeRules, setStoreRules] = useState<PublicStoreRules | null>(null);
  useEffect(() => {
    if (!stockSiteId) return;
    let cancelled = false;
    fetchPublicStoreSettings(stockSiteId).then((r) => {
      if (!cancelled) setStoreRules(r);
    });
    return () => {
      cancelled = true;
    };
  }, [stockSiteId]);

  // Automatic shipping rates (paid stores that configured them).
  const [autoShipping, setAutoShipping] = useState(false);
  useEffect(() => {
    if (!stockSiteId) return;
    let cancelled = false;
    fetchShippingEnabled(stockSiteId).then((on) => {
      if (!cancelled) setAutoShipping(on);
    });
    return () => {
      cancelled = true;
    };
  }, [stockSiteId]);

  // Voucher codes (paid stores with an active voucher).
  const [vouchersOn, setVouchersOn] = useState(false);
  useEffect(() => {
    if (!stockSiteId) return;
    let cancelled = false;
    fetchVoucherEnabled(stockSiteId).then((on) => {
      if (!cancelled) setVouchersOn(on);
    });
    return () => {
      cancelled = true;
    };
  }, [stockSiteId]);

  // Lead states
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSuccess, setLeadSuccess] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  // Visitor dark/light mode override (disimpan per-site di localStorage)
  const [localThemeMode, setLocalThemeMode] = useState<"light" | "dark" | null>(null);
  const themeStorageKey = `webjoz_site_theme_${siteData?.site?.id ?? subdomain ?? host ?? siteId ?? "default"}`;

  // Layout effect (bukan useEffect) supaya preferensi pengunjung diterapkan
  // SEBELUM paint pada render klien. Untuk HTML hasil SSR, kedip dicegah oleh
  // skrip inline `themeFlashGuard` di bawah, yang menyembunyikan root situs
  // sampai preferensi ini diterapkan.
  useIsomorphicLayoutEffect(() => {
    if (!siteData) return;
    try {
      const saved = localStorage.getItem(themeStorageKey);
      if (saved === "light" || saved === "dark") {
        setLocalThemeMode(saved);
      }
    } catch {}
    document.documentElement.removeAttribute("data-wj-theme-pending");
  }, [siteData, themeStorageKey]);

  const rawDesignToken = siteData?.design_token ?? null;
  const defaultThemeMode: "light" | "dark" = resolveSiteTheme(rawDesignToken);
  const resolvedThemeMode: "light" | "dark" = useMemo(() => {
    if (localThemeMode === "light" || localThemeMode === "dark") return localThemeMode;
    return defaultThemeMode;
  }, [localThemeMode, defaultThemeMode]);

  const effectiveDesignToken = useMemo(() => {
    if (!rawDesignToken) return localThemeMode ? { theme_mode: localThemeMode } : null;
    if (!localThemeMode) return rawDesignToken;
    return { ...rawDesignToken, theme_mode: localThemeMode };
  }, [rawDesignToken, localThemeMode]);

  const toggleThemeMode = () => {
    const next: "light" | "dark" = resolvedThemeMode === "dark" ? "light" : "dark";
    setLocalThemeMode(next);
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {}
  };

  const resolveHost = () => {
    if (host) return host;
    if (subdomain) {
      if (typeof window !== "undefined") {
        const currentHost = window.location.host;
        // Path-based local dev: localhost:3000/s/[subdomain]
        // Still query API as subdomain.localhost:3000 so the server matches the site record
        if (currentHost === "localhost:3000" || currentHost === "127.0.0.1:3000") {
          return `${subdomain}.localhost:3000`;
        }
        // Subdomain-based local dev (fallback): cafe-jogja.localhost:3000
        if (currentHost.includes("localhost") || currentHost.includes("127.0.0.1")) {
          return currentHost;
        }
      }
      return `${subdomain}.${process.env.NEXT_PUBLIC_BASE_DOMAIN ?? "webjoz.com"}`;
    }
    if (typeof window !== "undefined") {
      return window.location.host;
    }
    return "";
  };

  const targetHost = resolveHost();

  useEffect(() => {
    if (initial !== undefined) {
      // The server rendered this payload; only re-run the client-side effects
      // (SEO meta, tracking pixels, pageview) that need the browser.
      if (initial.kind === "ok") void applySiteEnhancements(initial.data);
      return;
    }
    if (!targetHost && !siteId) return;

    const fetchSite = async () => {
      try {
        setLoading(true);
        const endpoint = siteId 
          ? `${API_BASE_URL}/public/sites?site_id=${siteId}${previewToken ? `&preview_token=${previewToken}` : ""}`
          : `${API_BASE_URL}/public/sites?host=${targetHost}`;
          
        const res = await fetch(endpoint);
        if (!res.ok) {
          let failure: { code?: string; message?: string; data?: PlanExpiredPayload } | null = null;
          try {
            failure = await res.json();
          } catch {}
          if (failure?.code === "ERR_PLAN_EXPIRED") {
            setSuspended(failure.data || {});
            setError(null);
            return;
          }
          if (failure?.code === "ERR_SITE_LOCKED") {
            setLocked(failure.data || {});
            setError(null);
            return;
          }
          throw new Error(failure?.message || "Situs tidak ditemukan atau belum dipublikasi.");
        }
        const envelope = await res.json();
        if (envelope.status !== "success" || !envelope.data) {
          throw new Error(envelope.message || "Gagal memuat situs.");
        }

        const siteInfo = envelope.data?.site;
        let blogPosts: any[] = [];
        if (siteInfo?.id) {
          try {
            const blogRes = await fetch(`${API_BASE_URL}/public/sites/${siteInfo.id}/blog-posts`);
            if (blogRes.ok) {
              const blogEnvelope = await blogRes.json();
              if (blogEnvelope.status === "success" && Array.isArray(blogEnvelope.data)) {
                blogPosts = blogEnvelope.data;
              }
            }
          } catch {}
        }

        setSiteData({
          ...envelope.data,
          content: {
            ...stripRegeneratedMarkers(envelope.data.content),
            blog: blogPosts.length > 0 ? { posts: blogPosts } : undefined,
          },
        });
        setError(null);

        await applySiteEnhancements(envelope.data);

      } catch (err: any) {
        setError(err.message || "Terjadi kesalahan koneksi.");
      } finally {
        setLoading(false);
      }
    };

    fetchSite();
  }, [targetHost, initial]);

  useEffect(() => {
    if (siteData?.site?.language && typeof document !== "undefined") {
      document.documentElement.lang = siteData.site.language === "en" ? "en" : "id";
    }
  }, [siteData]);

  // A parked site must stay out of the index — the server sets this too, this
  // covers the client-rendered path.
  useEffect(() => {
    if (!suspended || typeof document === "undefined") return;
    document.documentElement.lang = suspended.language === "en" ? "en" : "id";
    const suspendedTitle = suspended.language === "en" ? "Website Suspended" : "Website Dijeda";
    document.title = suspended.site_name
      ? `${suspended.site_name} — ${suspendedTitle}`
      : suspendedTitle;
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement;
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex, nofollow, noarchive";
  }, [suspended]);

  // A locked site must also stay out of the index.
  useEffect(() => {
    if (!locked || typeof document === "undefined") return;
    document.documentElement.lang = locked.language === "en" ? "en" : "id";
    const lockedTitle = locked.language === "en" ? "Website Disabled" : "Website Dinonaktifkan";
    document.title = locked.site_name
      ? `${locked.site_name} — ${lockedTitle}`
      : lockedTitle;
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement;
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex, nofollow, noarchive";
  }, [locked]);

  const handleSubmitLead = async (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
    shipping_address?: string;
    notes?: string;
    type?: string;
    total_amount?: number | null;
    payload?: string;
    shipping_destination_id?: number;
    shipping_courier?: string;
    shipping_service?: string;
    voucher_code?: string;
    privacy_consent?: boolean;
  }): Promise<string | void> => {
    if (!siteData) return;
    try {
      setLeadSubmitting(true);
      setLeadError(null);
      
      const res = await fetch(`${API_BASE_URL}/public/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_id: siteData.site.id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          message: data.message,
          shipping_address: data.shipping_address || "",
          notes: data.notes || "",
          type: data.type || "contact",
          total_amount: data.total_amount ?? null,
          payload: data.payload || null,
          shipping_destination_id: data.shipping_destination_id ?? 0,
          shipping_courier: data.shipping_courier ?? "",
          shipping_service: data.shipping_service ?? "",
          voucher_code: data.voucher_code ?? "",
          privacy_consent: data.privacy_consent === true,
          source_url: window.location.href,
        }),
      });

      const envelope = await res.json();
      if (res.status === 410 || envelope?.code === "ERR_PLAN_EXPIRED") {
        // Site was parked while the visitor had the page open: swap to the
        // suspension view instead of showing a generic form error.
        setSuspended({
          site_name: siteData.site.name,
          subdomain: siteData.site.subdomain,
          expired_at: null,
          language: siteData.site.language,
        });
        return;
      }
      if (res.status === 403 || envelope?.code === "ERR_SITE_LOCKED") {
        // Site was locked while the visitor had the page open.
        setLocked({
          site_name: siteData.site.name,
          subdomain: siteData.site.subdomain,
          language: siteData.site.language,
        });
        return;
      }
      if (!res.ok || envelope.status !== "success") {
        const apiErr = new Error(envelope.message || "Gagal mengirim formulir.") as Error & { code?: string };
        apiErr.code = envelope?.code;
        throw apiErr;
      }

      setLeadSuccess(true);
      return envelope?.data?.order_no as string | undefined;
    } catch (err: any) {
      const message = err?.message || "Gagal mengirim pesan. Silakan coba beberapa saat lagi.";
      setLeadError(message);
      throw err instanceof Error ? err : new Error(message);
    } finally {
      setLeadSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 gap-4">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-sm font-medium tracking-wide text-slate-400">Memuat website Anda...</p>
      </div>
    );
  }

  if (suspended) {
    return (
      <SiteSuspended
        siteName={suspended.site_name}
        subdomain={suspended.subdomain}
        expiredAt={suspended.expired_at ?? null}
        language={suspended.language}
      />
    );
  }

  if (locked) {
    return (
      <SiteLocked
        siteName={locked.site_name}
        subdomain={locked.subdomain}
        language={locked.language}
      />
    );
  }

  if (error || !siteData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 px-6 text-center gap-4">
        <div className="w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(248,113,113,0.1)]">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-white">Situs Tidak Aktif</h1>
        <p className="text-slate-400 max-w-md text-sm leading-relaxed">
          {error || "Website yang Anda tuju belum terdaftar atau belum selesai dikonfigurasi di dashboard Webjoz."}
        </p>
      </div>
    );
  }

  const { content: rawContent, template_id, is_premium } = siteData;
  const content = applyStockToContent(rawContent, stockMap);
  const siteInfo = siteData.site;
  const isEN = siteInfo?.language === "en";

  const TemplateComponent = getTemplate(template_id)?.component ?? getTemplate("TEMPLATE_DYNAMIC")!.component;

  const salesMode = (siteInfo as { sales_mode?: string } | undefined)?.sales_mode;

  const renderedTemplate = (
    <InquiryContext.Provider value={salesMode === "chat" || salesMode === "lead" ? salesMode : null}>
    <OrderingContext.Provider value={salesMode === "store"}>
    <StoreRulesContext.Provider value={storeRules}>
    <ShippingContext.Provider value={autoShipping && stockSiteId ? { siteId: stockSiteId } : null}>
    <VoucherContext.Provider value={vouchersOn && stockSiteId ? { siteId: stockSiteId } : null}>
      <TemplateComponent
        viewMode="public"
        content={content}
        design_token={effectiveDesignToken}
        onSubmitLead={handleSubmitLead}
        leadSubmitting={leadSubmitting}
        leadSuccess={leadSuccess}
        leadError={leadError}
        isPremium={is_premium === true}
        language={isEN ? "en" : "id"}
      />
    </VoucherContext.Provider>
    </ShippingContext.Provider>
    </StoreRulesContext.Provider>
    </OrderingContext.Provider>
    </InquiryContext.Provider>
  );

  const showColorModeToggle = rawDesignToken?.layout?.show_color_mode_toggle !== false;

  const themeToggleButton = showColorModeToggle ? (
    <ColorModeFloatingToggle
      variant={rawDesignToken?.layout?.color_mode_toggle_variant}
      isDark={resolvedThemeMode === "dark"}
      onToggle={toggleThemeMode}
      isEN={isEN}
      className="fixed left-5 sm:left-6 bottom-5 sm:bottom-6 z-40"
    />
  ) : null;

  // Cegah kedip tema untuk pengunjung yang pernah memilih tema berbeda dari
  // default situs: HTML SSR selalu memakai tema default, jadi bila preferensi
  // tersimpan berbeda, root situs disembunyikan sampai hydration menerapkannya
  // (safety timeout 3 dtk bila JS gagal dimuat).
  const themeFlashGuard =
    siteData && !localThemeMode ? (
      <>
        <style
          dangerouslySetInnerHTML={{
            __html: "html[data-wj-theme-pending] [data-site-theme]{visibility:hidden}",
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem(${JSON.stringify(themeStorageKey)});if((s==="light"||s==="dark")&&s!==${JSON.stringify(defaultThemeMode)}){var d=document.documentElement;d.setAttribute("data-wj-theme-pending","1");setTimeout(function(){d.removeAttribute("data-wj-theme-pending")},3000)}}catch(e){}})();`,
          }}
        />
      </>
    ) : null;

  const showDomainBanner = siteId && siteInfo?.status === "published";
  const domainUrl = siteInfo?.subdomain
    ? `https://${siteInfo.subdomain}.${process.env.NEXT_PUBLIC_BASE_DOMAIN ?? "webjoz.com"}`
    : null;

  if (showDomainBanner && domainUrl) {
    return (
      <div className="flex flex-col h-screen overflow-hidden">
        {themeFlashGuard}
        <div className="flex-shrink-0 w-full bg-zinc-950 border-b border-zinc-800/80 px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm text-zinc-400">
          <span className="hidden sm:inline text-emerald-500">●</span>
          <span>
            Situs ini sudah live di{" "}
            <a
              href={domainUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-zinc-200 underline underline-offset-4 decoration-zinc-700 hover:text-white hover:decoration-zinc-400 transition-colors inline-flex items-center gap-1.5"
            >
              <span>{domainUrl}</span>
              <ExternalLink className="w-3 h-3 text-zinc-400 inline shrink-0" />
            </a>
          </span>
        </div>
        <div id="preview-scroll-container" className="flex-1 min-h-0 overflow-y-auto">
          {renderedTemplate}
        </div>
        {themeToggleButton}
      </div>
    );
  }

  return (
    <>
      {themeFlashGuard}
      {renderedTemplate}
      {!previewToken && <ProductLinks content={content} isEN={isEN} />}
      {themeToggleButton}
    </>
  );
}
