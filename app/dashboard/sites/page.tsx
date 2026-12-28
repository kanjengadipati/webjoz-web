"use client";
import CongratsModal from "./[id]/modals/CongratsModal";
import PublishModal from "./[id]/modals/PublishModal";
import { useSiteCommerce } from "@/lib/use-site-commerce";
import { Briefcase } from "lucide-react";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request, ApiError } from "@/lib/api/client";
import {
  Globe, Loader2, RefreshCw, Edit3, Trash2,
  Check, Copy, Info, CheckCircle2, AlertCircle,
  Search, TriangleAlert, X, MoreVertical, EyeOff, Rocket,
  FileText, ShoppingBag, Utensils, Star, Code, Link2, ShieldOff, SlidersHorizontal, Settings
} from "lucide-react";
import { Button, Dialog } from "webjoz-ui";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { encodeSiteId } from "@/lib/sqids";
import { BASE_DOMAIN } from "@/lib/site-config";
import ModerationBlock, { type ModerationViolation } from "@/components/moderation-block";

/* ── Delete Confirmation Modal ─────────────────────────────────────── */
interface DeleteModalProps {
  siteName: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
  isFreePlan: boolean;
}

function DeleteConfirmModal({ siteName, onConfirm, onCancel, loading, isFreePlan }: DeleteModalProps) {
  const { t } = useI18n();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={!loading ? onCancel : undefined}
      />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-md bg-card border border-red-500/20 rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 p-6 space-y-5">
        {!loading && (
          <button
            onClick={onCancel}
            className="absolute top-4 right-4 text-muted-foreground hover:text-white transition-colors cursor-pointer"
            aria-label={t("dashboard.sites.close")}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Icon */}
        <div className="flex items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
            <TriangleAlert className="w-7 h-7 text-red-400" />
          </div>
        </div>

        {/* Text */}
        <div className="text-center space-y-2">
          <h2 id="delete-modal-title" className="text-lg font-bold text-foreground">
            {t("dashboard.sites.deleteTitle")}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t("dashboard.sites.deleteBody", undefined, { name: siteName })}
          </p>
        </div>

        {/* Warning notice */}
        <div className="flex items-start gap-2.5 bg-red-950/20 border border-red-500/20 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 leading-relaxed">
            {t("dashboard.sites.deleteWarning")}
          </p>
        </div>

        {isFreePlan && (
          <div className="flex items-start gap-2.5 bg-amber-950/20 border border-amber-500/20 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300 leading-relaxed">
              {t("dashboard.sites.deleteFreeNotice")}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <Button
            variant="outline"
            className="flex-1 rounded-xl h-10 text-sm border-border hover:bg-muted/50"
            onClick={onCancel}
            disabled={loading}
          >
            {t("dashboard.sites.cancel")}
          </Button>
          <Button
            className="flex-1 rounded-xl h-10 text-sm bg-red-600 hover:bg-red-700 text-foreground border-0 gap-2 cursor-pointer"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("dashboard.sites.deleting")}
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                {t("dashboard.sites.deleteConfirm")}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ── Rename Modal ─────────────────────────────────────── */
interface RenameModalProps {
  currentName: string;
  onConfirm: (newName: string) => void;
  onCancel: () => void;
  loading: boolean;
}

function RenameModal({ currentName, onConfirm, onCancel, loading }: RenameModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState(currentName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && name.trim() !== currentName) {
      onConfirm(name.trim());
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={!loading ? onCancel : undefined}
      />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 p-6">
        {!loading && (
          <button
            onClick={onCancel}
            className="absolute top-4 right-4 text-muted-foreground hover:text-white transition-colors cursor-pointer"
            aria-label={t("dashboard.sites.close")}
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-foreground">{t("dashboard.sites.renameTitle")}</h2>
            <p className="text-xs text-muted-foreground">{t("dashboard.sites.renameDesc")}</p>
          </div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-[14px] text-foreground outline-none focus:border-primary/60 placeholder:text-muted-foreground"
            required
            autoFocus
          />
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1 rounded-xl h-10 text-sm border-border hover:bg-muted/50"
              onClick={onCancel}
              disabled={loading}
            >
              {t("dashboard.sites.cancel")}
            </Button>
            <Button
              type="submit"
              className="flex-1 rounded-xl h-10 text-sm bg-primary text-primary-foreground border-0 cursor-pointer"
              disabled={loading || !name.trim() || name.trim() === currentName}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t("dashboard.sites.save")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Iframe Preview ─────────────────────────────────────── */
interface IframePreviewProps {
  siteId: number;
}

function IframePreview({ siteId }: IframePreviewProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();

  useEffect(() => {
    if (!token || !activeTenantId) return;
    const fetchToken = async () => {
      try {
        const res = await request<{ token: string }>(`/sites/${siteId}/preview-token`, {
          headers: { "X-Tenant-ID": activeTenantId.toString() },
        }, token);
        if (res.status === "success" && res.data?.token) {
          setPreviewToken(res.data.token);
        }
      } catch {
        // Silently fail — iframe will show 404 for draft sites without token
      }
    };
    fetchToken();
  }, [siteId, token, activeTenantId]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        setScale(width / 1200);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const previewSrc = previewToken
    ? `/preview/${siteId}?preview_token=${encodeURIComponent(previewToken)}`
    : `/preview/${siteId}`;

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-background">
      <iframe
        src={previewSrc}
        loading="lazy"
        className="absolute top-0 left-0 border-0 pointer-events-none origin-top-left"
        style={{
          width: "1200px",
          height: "675px",
          transform: `scale(${scale})`,
        }}
      />
      {/* Overlay to catch clicks */}
      <div className="absolute inset-0 z-10 cursor-pointer bg-transparent" />
    </div>
  );
}

interface Site {
  id: number;
  created_at: string;
  updated_at: string;
  tenant_id: number;
  name: string;
  template_id: string;
  status: "draft" | "published";
  published_at?: string;
  subdomain: string;
  has_catalog: boolean;
  has_menu: boolean;
  admin_locked?: boolean;
  admin_lock_reason?: string;
}

interface Domain {
  id: number;
  created_at: string;
  tenant_id: number;
  site_id: number;
  domain: string;
  type: string;
  status: "pending" | "verified" | "failed";
  verified_at?: string;
}

/** Chip portfolio — fetch commerce type per-card, pakai shared cache dari useSiteCommerce. */
function PortfolioChip({ siteId, label }: { siteId: number; label: string }) {
  const commerce = useSiteCommerce(siteId);
  if (commerce !== "portfolio") return null;
  return (
    <Link
      href={`/dashboard/sites/${encodeSiteId(siteId)}/portfolio`}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/70 hover:border-border transition-all text-[11px] font-medium"
    >
      <Briefcase className="w-3 h-3 text-muted-foreground/80" />
      {label}
    </Link>
  );
}

export default function SitesPage() {
  const router = useRouter();
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const {
    activeTenantId, activeTenant, loading: tenantLoading
  } = useActiveTenant();

  const [sites, setSites] = useState<Site[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Modals & action targets
  const [deleteTarget, setDeleteTarget] = useState<Site | null>(null);
  const [renameTarget, setRenameTarget] = useState<Site | null>(null);
  const [publishTarget, setPublishTarget] = useState<Site | null>(null);
  const [publishedSiteTarget, setPublishedSiteTarget] = useState<Site | null>(null);
  const [moderationViolations, setModerationViolations] = useState<ModerationViolation[] | null>(null);
  const [appealSubmitting, setAppealSubmitting] = useState(false);
  const [appealed, setAppealed] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [currentFilter, setCurrentFilter] = useState<"all" | "draft" | "published">("all");
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    setLimit(10);
  }, [searchQuery, currentFilter]);

  const fetchSites = async () => {
    if (!token || !activeTenantId) return;
    try {
      setLoading(true);
      const [sitesRes, domainsRes] = await Promise.all([
        request<Site[]>("/sites", {
          headers: { "X-Tenant-ID": activeTenantId.toString() }
        }, token),
        request<Domain[]>("/domains", {
          headers: { "X-Tenant-ID": activeTenantId.toString() }
        }, token)
      ]);
      setSites(sitesRes.data || []);
      setDomains(domainsRes.data || []);
    } catch (err: any) {
      pushToast(err.message || t("dashboard.sites.errorLoadSites"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTenantId) {
      fetchSites();
    } else {
      setSites([]);
    }
  }, [activeTenantId]);

  // Observer for congratulatory redirect from editor
  useEffect(() => {
    if (sites.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const pubId = params.get("published_id");
      if (pubId) {
        const found = sites.find(s => s.id.toString() === pubId);
        if (found) {
          setPublishedSiteTarget(found);
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    }
  }, [sites]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleOutsideClick = () => {
      setActiveDropdown(null);
    };
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  const handlePublishWithSubdomain = async (subdomain: string, contentVerified?: boolean) => {
    if (!publishTarget || !token || !activeTenantId) return;
    try {
      setActionLoading(publishTarget.id);

      // 1. Update subdomain
      await request(`/sites/${publishTarget.id}`, {
        method: "PATCH",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({
          name: publishTarget.name,
          template_id: publishTarget.template_id,
          subdomain: subdomain,
        })
      }, token);

      // 2. Publish
      await request<Site>(`/sites/${publishTarget.id}/publish`, {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ content_verified: contentVerified === true }),
      }, token);

      pushToast(t("dashboard.sites.toastPublished"), "success");
      const tempSite = { ...publishTarget, subdomain, status: "published" as const };
      setPublishTarget(null);
      setPublishedSiteTarget(tempSite);
      fetchSites();
    } catch (err) {
      const apiErr = err as { code?: string; message?: string; details?: unknown };
      if (apiErr.code === "MODERATION_VIOLATIONS" && Array.isArray(apiErr.details)) {
        setModerationViolations(apiErr.details as ModerationViolation[]);
        setAppealed(false);
        return;
      }
      if (apiErr.code === "ERR_SUBDOMAIN_TAKEN") {
        pushToast(t("dashboard.sites.toastSubdomainTaken"), "error");
        return;
      }
      if (apiErr.code === "ERR_SUBDOMAIN_RESERVED") {
        pushToast(t("dashboard.sites.subdomainReservedHint"), "error");
        return;
      }
      pushToast(apiErr.message || t("dashboard.sites.toastPublishFailed"), "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handleAppealSubmit = async (message: string) => {
    if (!publishTarget || !token || !activeTenantId) return;
    setAppealSubmitting(true);
    try {
      await request(`/sites/${publishTarget.id}/appeal`, {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({ message }),
      }, token);
      setAppealed(true);
    } catch (err) {
      const apiErr = err as Error;
      pushToast(apiErr.message || t("dashboard.sites.moderationAppealFailed"), "error");
    } finally {
      setAppealSubmitting(false);
    }
  };

  const handleUnpublish = async (site: Site) => {
    if (!token || !activeTenantId) return;
    try {
      setActionLoading(site.id);
      await request<Site>(`/sites/${site.id}/unpublish`, {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);
      pushToast(t("dashboard.sites.toastUnpublished"), "success");
      fetchSites();
    } catch (err: any) {
      pushToast(err.message || t("dashboard.sites.toastUnpublishFailed"), "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRenameSite = async (newName: string) => {
    if (!renameTarget || !token || !activeTenantId) return;
    try {
      setActionLoading(renameTarget.id);
      await request(`/sites/${renameTarget.id}`, {
        method: "PATCH",
        headers: { "X-Tenant-ID": activeTenantId.toString() },
        body: JSON.stringify({
          name: newName,
          template_id: renameTarget.template_id,
          subdomain: renameTarget.subdomain
        })
      }, token);
      pushToast(t("dashboard.sites.toastRenamed"), "success");
      setRenameTarget(null);
      fetchSites();
    } catch (err: any) {
      pushToast(err.message || t("dashboard.sites.toastRenameFailed"), "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteSite = async () => {
    if (!deleteTarget || !token || !activeTenantId) return;
    try {
      setActionLoading(deleteTarget.id);
      await request(`/sites/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);
      pushToast(t("dashboard.sites.toastDeleted"), "success");
      setDeleteTarget(null);
      fetchSites();
    } catch (err: any) {
      pushToast(err.message || t("dashboard.sites.toastDeleteFailed"), "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDuplicateSite = async (site: Site) => {
    if (!token || !activeTenantId) return;
    try {
      setActionLoading(site.id);
      pushToast(t("dashboard.sites.toastDuplicating"), "info");

      await request(`/sites/${site.id}/duplicate`, {
        method: "POST",
        headers: { "X-Tenant-ID": activeTenantId.toString() }
      }, token);

      pushToast(t("dashboard.sites.toastDuplicated"), "success");
      fetchSites();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined;
      if (code === "ERR_SITE_LIMIT") {
        pushToast(t("dashboard.sites.toastSiteLimitReached"), "error");
      } else {
        pushToast(err instanceof Error ? err.message : t("dashboard.sites.toastDuplicateError"), "error");
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleCopyLink = (site: Site) => {
    if (isTemporarySubdomain(site.subdomain)) return;
    const url = getSiteUrl(site, true);
    navigator.clipboard.writeText(url);
    setCopiedId(site.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const isTemporarySubdomain = (subdomain: string) => subdomain.startsWith("draft-");

  const getFriendlyDisplayDomain = (site: Site) => {
    const customDom = domains.find(d => d.site_id === site.id);
    if (customDom) {
      return customDom.domain;
    }
    const host = typeof window !== "undefined" ? window.location.host : "";
    let domainPart = "webjoz.com";
    if (host && !host.includes("localhost") && !host.includes("127.0.0.1")) {
      const parts = host.split(".");
      domainPart = parts.length >= 3 ? parts.slice(1).join(".") : host;
    }
    return `${site.subdomain}.${domainPart}`;
  };

  const getSiteUrl = (site: Site, forceProduction = false) => {
    const customDom = domains.find(d => d.site_id === site.id);
    if (customDom) {
      return `https://${customDom.domain}`;
    }
    const subdomain = site.subdomain;
    if (typeof window === "undefined") return `http://localhost:3000/s/${subdomain}`;
    const host = window.location.host;
    if (!forceProduction && (host.includes("localhost") || host.includes("127.0.0.1"))) {
      return `http://localhost:3000/s/${subdomain}`;
    }
    const domainPart = host.includes("localhost") || host.includes("127.0.0.1")
      ? "webjoz.com"
      : (host.substring(host.indexOf(".") + 1) || "webjoz.com");
    return `https://${subdomain}.${domainPart}`;
  };

  const getFriendlyDate = (site: Site, tr = t, dateLocale = "id-ID") => {
    const isLive = site.status === "published";
    const dateStr = isLive ? (site.published_at || site.updated_at || site.created_at) : (site.updated_at || site.created_at);
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    const prefix = isLive ? tr("dashboard.sites.publishedPrefix") : tr("dashboard.sites.updatedPrefix");

    if (diffMins < 1) return tr("dashboard.sites.justNow", undefined, { prefix });
    if (diffMins < 60) return tr("dashboard.sites.minutesAgo", undefined, { prefix, n: String(diffMins) });
    if (diffHours < 24) return tr("dashboard.sites.hoursAgo", undefined, { prefix, n: String(diffHours) });
    if (diffDays === 1) return tr("dashboard.sites.yesterday", undefined, { prefix });
    if (diffDays < 7) return tr("dashboard.sites.daysAgo", undefined, { prefix, n: String(diffDays) });

    return `${prefix} ${date.toLocaleDateString(dateLocale, {
      day: "numeric",
      month: "short",
    })}`;
  };

  const dateLocale = locale === "id" ? "id-ID" : "en-US";

  if (tenantLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 gap-3">
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
        <p className="text-xs text-muted-foreground">{t("dashboard.sites.connectingWorkspace")}</p>
      </div>
    );
  }

  // Filtered lists
  const filteredSites = sites.filter(site => {
    const matchesSearch = site.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      site.subdomain.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = currentFilter === "all" || site.status === currentFilter;
    return matchesSearch && matchesFilter;
  });

  const displayedSites = filteredSites.slice(0, limit);

  // Counts
  const countAll = sites.length;
  const countDraft = sites.filter(s => s.status === "draft").length;
  const countPublished = sites.filter(s => s.status === "published").length;

  return (
    <div className="wrap max-w-[1080px] mx-auto text-foreground font-sans pb-20 space-y-6">
      {/* Modals */}
      {deleteTarget && (
        <DeleteConfirmModal
          siteName={deleteTarget.name}
          onConfirm={handleDeleteSite}
          onCancel={() => setDeleteTarget(null)}
          loading={actionLoading === deleteTarget.id}
          isFreePlan={activeTenant?.tenant?.plan === "free"}
        />
      )}

      {renameTarget && (
        <RenameModal
          currentName={renameTarget.name}
          onConfirm={handleRenameSite}
          onCancel={() => setRenameTarget(null)}
          loading={actionLoading === renameTarget.id}
        />
      )}

      {publishTarget && (
        <PublishModal
          site={publishTarget}
          siteId={String(publishTarget.id)}
          onConfirm={handlePublishWithSubdomain}
          onCancel={() => {
            setPublishTarget(null);
            setModerationViolations(null);
            setAppealed(false);
          }}
          loading={actionLoading === publishTarget.id}
          violations={moderationViolations ?? undefined}
          onAppealSubmit={handleAppealSubmit}
          appealLoading={appealSubmitting}
          appealDone={appealed}
        />
      )}

      {publishedSiteTarget && (
        <CongratsModal
          site={publishedSiteTarget}
          siteId={publishedSiteTarget.id}
          onClose={() => setPublishedSiteTarget(null)}
          displayDomain={getFriendlyDisplayDomain(publishedSiteTarget)}
          siteUrl={getSiteUrl(publishedSiteTarget)}
        />
      )}


      {/* Search Input bar */}
      <div className="relative">
        <Search className="absolute left-[18px] top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          placeholder={t("dashboard.sites.searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-muted/60 border border-border hover:border-border focus:border-primary/50 rounded-full py-3.5 pl-12 pr-6 text-[15px] text-foreground outline-none transition-all placeholder:text-muted-foreground"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {t("dashboard.sites.reset")}
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 w-full flex-nowrap">
        <button
          onClick={() => setCurrentFilter("all")}
          className={`shrink-0 text-xs sm:text-[13.5px] px-3.5 sm:px-4 py-2 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${currentFilter === "all"
              ? "bg-foreground text-background border-foreground font-semibold"
              : "bg-transparent border-border text-muted-foreground hover:border-border hover:text-foreground"
            }`}
        >
          {t("dashboard.sites.filterAll")} <span className={`text-[11px] font-mono ${currentFilter === "all" ? "text-background/70 font-bold" : "text-muted-foreground"}`}>{countAll}</span>
        </button>
        <button
          onClick={() => setCurrentFilter("draft")}
          className={`shrink-0 text-xs sm:text-[13.5px] px-3.5 sm:px-4 py-2 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${currentFilter === "draft"
              ? "bg-foreground text-background border-foreground font-semibold"
              : "bg-transparent border-border text-muted-foreground hover:border-border hover:text-foreground"
            }`}
        >
          {t("dashboard.sites.filterDraft")} <span className={`text-[11px] font-mono ${currentFilter === "draft" ? "text-background/70 font-bold" : "text-muted-foreground"}`}>{countDraft}</span>
        </button>
        <button
          onClick={() => setCurrentFilter("published")}
          className={`shrink-0 text-xs sm:text-[13.5px] px-3.5 sm:px-4 py-2 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${currentFilter === "published"
              ? "bg-foreground text-background border-foreground font-semibold"
              : "bg-transparent border-border text-muted-foreground hover:border-border hover:text-foreground"
            }`}
        >
          {t("dashboard.sites.filterPublished")} <span className={`text-[11px] font-mono ${currentFilter === "published" ? "text-background/70 font-bold" : "text-muted-foreground"}`}>{countPublished}</span>
        </button>
      </div>

      {/* Grid of Site Cards */}
      {loading && sites.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border/60 rounded-2xl p-[18px] flex flex-col gap-3.5 animate-pulse">
              {/* Browser Mockup Skeleton */}
              <div className="w-full rounded-xl overflow-hidden border border-border/50 bg-muted/20">
                <div className="h-6 px-2.5 bg-muted/50 border-b border-border/40 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/20" />
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/20" />
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/20" />
                  </div>
                  <div className="h-3 bg-muted-foreground/15 rounded-full w-20" />
                  <div className="w-5" />
                </div>
                <div className="w-full aspect-[16/9.5] bg-muted/30" />
              </div>
              {/* Title & Badge Skeleton */}
              <div className="flex justify-between items-center gap-2 pt-0.5">
                <div className="h-5 bg-muted rounded-md w-36" />
                <div className="h-5 bg-muted rounded-full w-14" />
              </div>
              {/* Domain bar skeleton */}
              <div className="h-9 bg-muted/40 rounded-lg w-full" />
              {/* Timestamp skeleton */}
              <div className="h-3.5 bg-muted/30 rounded w-28" />
              {/* Action buttons skeleton */}
              <div className="grid grid-cols-2 gap-2">
                <div className="h-9 bg-muted/60 rounded-xl" />
                <div className="h-9 bg-muted/60 rounded-xl" />
              </div>
              {/* Quick links skeleton */}
              <div className="flex gap-1.5 pt-0.5">
                <div className="h-6 bg-muted/30 rounded-lg w-12" />
                <div className="h-6 bg-muted/30 rounded-lg w-14" />
                <div className="h-6 bg-muted/30 rounded-lg w-10" />
                <div className="h-6 bg-muted/30 rounded-lg w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredSites.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl py-16 px-6 text-center max-w-lg mx-auto flex flex-col items-center gap-3">
          <div className="w-12 h-12 bg-muted/40 border border-border rounded-full flex items-center justify-center text-muted-foreground">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg text-foreground m-0">{t("dashboard.sites.noSitesMatch")}</h3>
          <p className="text-sm text-muted-foreground m-0 max-w-sm leading-relaxed">
            {t("dashboard.sites.noSitesMatchDesc")}
          </p>
          {searchQuery && (
            <Button variant="outline" className="rounded-xl text-xs h-8 border-border hover:bg-muted/50 mt-2" onClick={() => setSearchQuery("")}>
              {t("dashboard.sites.clearSearch")}
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
            {displayedSites.map((site) => {
              const isLive = site.status === "published";
              const isDraftSubdomain = isTemporarySubdomain(site.subdomain);

              return (
                <div
                  key={site.id}
                  onClick={() => router.push(`/dashboard/sites/${encodeSiteId(site.id)}`)}
                  className="bg-card border border-border rounded-2xl p-[18px] flex flex-col gap-3.5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_16px_32px_-12px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)] group relative cursor-pointer"
                >
                  {/* Browser Mockup Frame */}
                  <div className="w-full rounded-xl overflow-hidden border border-border/80 bg-muted/30 shadow-sm group-hover:border-primary/30 group-hover:shadow-md transition-all duration-300">
                    {/* Mockup Titlebar */}
                    <div className="h-6 px-2.5 bg-muted/60 border-b border-border/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-400/80" />
                        <span className="w-2 h-2 rounded-full bg-amber-400/80" />
                        <span className="w-2 h-2 rounded-full bg-emerald-400/80" />
                      </div>
                      <div className="flex-1 max-w-[130px] h-3.5 bg-background/60 rounded-full flex items-center justify-center px-2">
                        <span className="text-[8.5px] font-mono text-muted-foreground/80 truncate">
                          {site.subdomain ? `${site.subdomain}.${BASE_DOMAIN}` : BASE_DOMAIN}
                        </span>
                      </div>
                      <div className="w-5" />
                    </div>
                    {/* Preview iframe */}
                    <div className="w-full aspect-[16/9.5] relative overflow-hidden select-none bg-muted/40">
                      <IframePreview siteId={site.id} />
                    </div>
                  </div>

                  {/* Header / Info Row */}
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-semibold text-foreground m-0 truncate leading-tight group-hover:text-primary transition-colors">{site.name}</h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 relative">
                      {/* Locked badge */}
                      {site.admin_locked && (
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-rose-500/15 dark:bg-rose-500/12 text-rose-500 border border-rose-500/35 flex items-center gap-1">
                          <ShieldOff className="w-3 h-3" />
                          {t("dashboard.sites.statusLocked")}
                        </span>
                      )}
                      {/* Status badge */}
                      <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${isLive
                          ? "bg-emerald-500/15 dark:bg-[#34c77b]/12 text-[#34c77b] border border-[#34c77b]/35 flex items-center gap-1"
                          : "bg-muted/60 text-muted-foreground"
                        }`}>
                        {isLive && <span className="w-1.5 h-1.5 rounded-full bg-[#34c77b]" />}
                        {isLive ? t("dashboard.sites.statusLive") : t("dashboard.sites.statusDraft")}
                      </span>

                      {/* 3-dots Dropdown Trigger */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdown(activeDropdown === site.id ? null : site.id);
                          }}
                          className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                          aria-label={t("dashboard.sites.moreOptions")}
                        >
                          <MoreVertical className="w-4.5 h-4.5" />
                        </button>

                        {activeDropdown === site.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute top-8 right-0 z-20 bg-popover border border-border rounded-lg p-1.5 min-w-[175px] shadow-2xl flex flex-col gap-0.5 animate-in fade-in slide-in-from-top-1 duration-150"
                          >
                            <Link
                              href={`/dashboard/sites/${encodeSiteId(site.id)}/blog`}
                              onClick={() => setActiveDropdown(null)}
                              className="w-full text-left text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md flex items-center gap-2 transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.linkBlog")}
                            </Link>
                            <Link
                              href={`/dashboard/sites/${encodeSiteId(site.id)}/seo`}
                              onClick={() => setActiveDropdown(null)}
                              className="w-full text-left text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md flex items-center gap-2 transition-colors"
                            >
                              <Search className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.linkSeo")}
                            </Link>
                            <Link
                              href={`/dashboard/sites/${encodeSiteId(site.id)}/integrations`}
                              onClick={() => setActiveDropdown(null)}
                              className="w-full text-left text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md flex items-center gap-2 transition-colors"
                            >
                              <Code className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.linkIntegrations")}
                            </Link>
                            <Link
                              href={`/dashboard/sites/${encodeSiteId(site.id)}/testimonials`}
                              onClick={() => setActiveDropdown(null)}
                              className="w-full text-left text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md flex items-center gap-2 transition-colors"
                            >
                              <Star className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.linkTestimonials")}
                            </Link>
                            <div className="my-1 border-t border-border/60" />
                            <button
                              onClick={() => {
                                handleDuplicateSite(site);
                                setActiveDropdown(null);
                              }}
                              disabled={actionLoading === site.id}
                              className="w-full text-left bg-transparent border-none text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md cursor-pointer flex items-center gap-2 transition-colors disabled:opacity-50"
                            >
                              <Copy className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.actionDuplicate")}
                            </button>
                            <button
                              onClick={() => {
                                setRenameTarget(site);
                                setActiveDropdown(null);
                              }}
                              className="w-full text-left bg-transparent border-none text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md cursor-pointer flex items-center gap-2 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.actionRename")}
                            </button>
                            {isLive && (
                              <button
                                onClick={() => {
                                  handleUnpublish(site);
                                  setActiveDropdown(null);
                                }}
                                disabled={actionLoading === site.id}
                                className="w-full text-left bg-transparent border-none text-foreground hover:bg-muted/70 text-[13.5px] px-2.5 py-2 rounded-md cursor-pointer flex items-center gap-2 transition-colors disabled:opacity-50"
                              >
                                <EyeOff className="w-3.5 h-3.5 text-muted-foreground" /> {t("dashboard.sites.actionUnpublish")}
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setDeleteTarget(site);
                                setActiveDropdown(null);
                              }}
                              disabled={actionLoading === site.id}
                              className="w-full text-left bg-transparent border-none text-[#f0556b] hover:bg-[#f0556b]/10 text-[13.5px] px-2.5 py-2 rounded-md cursor-pointer flex items-center gap-2 transition-colors disabled:opacity-50 font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> {t("dashboard.sites.actionDelete")}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Admin lock notice */}
                  {site.admin_locked && (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 flex items-start gap-2">
                      <ShieldOff className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 text-[11.5px] leading-relaxed">
                        <span className="font-semibold text-rose-500">
                          {t("dashboard.sites.lockedNotice")}
                        </span>
                        {site.admin_lock_reason && (
                          <span className="text-rose-500/90"> — {site.admin_lock_reason}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* URL / Subdomain Row */}
                  <div className="bg-muted/60 rounded-lg px-3 py-2 flex items-center justify-between gap-2 border border-border/20">
                    <div className="flex items-center gap-2 min-w-0">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      {(!isLive || isDraftSubdomain) ? (
                        <span className="text-[12px] text-muted-foreground italic truncate">
                          {t("dashboard.sites.domainNotSet")}
                        </span>
                      ) : (
                        <span className="text-[12.5px] text-foreground font-mono truncate select-all">
                          {getFriendlyDisplayDomain(site)}
                        </span>
                      )}
                    </div>
                    {isLive && !isDraftSubdomain && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleCopyLink(site); }}
                        className={`p-1 text-muted-foreground hover:text-foreground hover:bg-muted/70 rounded transition-all cursor-pointer shrink-0 ${copiedId === site.id ? "text-[#34c77b] bg-[#34c77b]/10" : ""}`}
                        aria-label={t("dashboard.sites.copyLink")}
                      >
                        {copiedId === site.id ? <Check className="w-3.5 h-3.5 text-[#34c77b]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Modification Time Row */}
                  <div className="flex items-center gap-1 text-[11.5px] text-muted-foreground font-medium">
                    <Info className="w-3.5 h-3.5" />
                    <span>{getFriendlyDate(site, t, dateLocale)}</span>
                  </div>

                  {/* Primary card actions */}
                  <div className="grid grid-cols-2 gap-2 border-t border-border pt-3.5 mt-1">
                    <Link
                      href={`/dashboard/sites/${encodeSiteId(site.id)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="min-w-0 h-9 px-2.5 rounded-xl border border-border text-foreground hover:bg-muted/50 transition-all font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t("dashboard.sites.editPreview")}</span>
                    </Link>

                    {isLive ? (
                      <button
                        onClick={(e) => { e.stopPropagation(); window.open(getSiteUrl(site), "_blank"); }}
                        className="min-w-0 h-9 px-2.5 rounded-xl border border-border bg-muted/60 text-foreground hover:bg-muted/70 transition-all font-semibold text-[11px] cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t("dashboard.sites.viewSite")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPublishTarget(site);
                          setModerationViolations(null);
                          setAppealed(false);
                        }}
                        disabled={actionLoading === site.id}
                        className="btn-primary min-w-0 rounded-xl h-9 px-2.5 text-[11px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {actionLoading === site.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <>
                            <Rocket className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t("dashboard.sites.publish")}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Secondary action shortcut pills (kept concise on 1 row; full nav is in SiteSubNav) */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/40">
                    {site.has_catalog && (
                      <Link
                        href={`/dashboard/sites/${encodeSiteId(site.id)}/katalog`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/70 hover:border-border transition-all text-[11px] font-medium"
                      >
                        <ShoppingBag className="w-3 h-3 text-muted-foreground/80" />
                        {t("dashboard.sites.linkCatalog")}
                      </Link>
                    )}
                    {site.has_menu && (
                      <Link
                        href={`/dashboard/sites/${encodeSiteId(site.id)}/katalog`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/70 hover:border-border transition-all text-[11px] font-medium"
                      >
                        <Utensils className="w-3 h-3 text-muted-foreground/80" />
                        {t("dashboard.sites.linkMenu")}
                      </Link>
                    )}
                    {(site.has_catalog || site.has_menu) && (
                      <Link
                        href={`/dashboard/sites/${encodeSiteId(site.id)}/store`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/70 hover:border-border transition-all text-[11px] font-medium"
                      >
                        <SlidersHorizontal className="w-3 h-3 text-muted-foreground/80" />
                        {t("dashboard.sites.linkStore", "Toko")}
                      </Link>
                    )}
                    <PortfolioChip siteId={site.id} label={t("dashboard.sites.linkPortfolio", "Portfolio")} />
                    <Link
                      href={(() => {
                        const customDom = domains.find(d => d.site_id === site.id);
                        return customDom
                          ? `/dashboard/domains?domain_id=${customDom.id}`
                          : `/dashboard/domains?site_id=${encodeSiteId(site.id)}`;
                      })()}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-primary/35 bg-primary/[0.04] text-primary hover:text-primary hover:bg-primary/[0.08] hover:border-primary/50 transition-all text-[11px] font-semibold"
                    >
                      <Link2 className="w-3 h-3 text-primary" />
                      {t("dashboard.sites.linkCustomDomain")}
                    </Link>
                    <Link
                      href={`/dashboard/sites/${encodeSiteId(site.id)}`}
                      onClick={(e) => e.stopPropagation()}
                      title={t("dashboard.sites.manageSite", "Kelola website")}
                      aria-label={t("dashboard.sites.manageSite", "Kelola website")}
                      className="ml-auto inline-flex items-center justify-center p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Load More Button */}
          {filteredSites.length > limit && (
            <div className="flex justify-center pt-4">
              <button
                onClick={() => setLimit(prev => prev + 10)}
                className="bg-transparent border border-border hover:bg-muted/50 text-foreground font-medium text-xs px-6 py-2.5 rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> {t("dashboard.sites.loadMore")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
