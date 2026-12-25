"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { request } from "@/lib/api/client";
import { usePermissions } from "@/hooks/use-permissions";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { tenantHost, tenantSiteUrl } from "@/lib/site-config";
import {
  Globe,
  Loader2,
  Search,
  ShieldOff,
  Lock,
  Unlock,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
} from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, CustomSelect, Dialog, Input, Textarea } from "webjoz-ui";

interface AdminSiteItem {
  id: number;
  hash_id: string;
  name: string;
  subdomain: string;
  status: string;
  language: string;
  published_at?: string | null;
  updated_at: string;
  tenant_name: string;
  tenant_slug?: string;
  admin_locked: boolean;
  admin_lock_reason?: string;
  admin_locked_at?: string | null;
}

const PAGE_SIZE = 20;

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function isDraftSubdomain(subdomain: string): boolean {
  return subdomain.startsWith("draft-");
}

export default function AdminSitesPage() {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const { role } = usePermissions();

  const isAdmin = role === "superadmin" || role === "admin";

  const [sites, setSites] = useState<AdminSiteItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const [lockTarget, setLockTarget] = useState<AdminSiteItem | null>(null);
  const [lockReason, setLockReason] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [unlockTarget, setUnlockTarget] = useState<AdminSiteItem | null>(null);
  const [moveTarget, setMoveTarget] = useState<AdminSiteItem | null>(null);
  const [tenants, setTenants] = useState<Array<{ id: number; name: string; slug: string; owner_email?: string }>>([]);
  const [targetTenantId, setTargetTenantId] = useState<string>("");
  const [tenantFilter, setTenantFilter] = useState<string>("");
  const [loadingTenants, setLoadingTenants] = useState(false);

  const loadSites = useCallback(async () => {
    if (!token || !isAdmin) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(page * PAGE_SIZE),
      });
      if (query.trim()) params.set("search", query.trim());
      const res = await request<AdminSiteItem[]>(`/admin/sites?${params.toString()}`, {}, token);
      setSites(res.data || []);
      setTotal(Number(res.meta?.total ?? 0));
    } catch (err) {
      pushToast(errorMessage(err, t("dashboard.adminSites.loadFailed")), "error");
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, page, query, pushToast, t]);

  useEffect(() => {
    (async () => {
      await loadSites();
    })();
  }, [loadSites]);

  const openMove = async (site: AdminSiteItem) => {
    setMoveTarget(site);
    setTargetTenantId("");
    setTenantFilter("");
    if (tenants.length === 0 && token) {
      setLoadingTenants(true);
      try {
        const res = await request<Array<{ id: number; name: string; slug: string; owner_email?: string }>>("/tenants/admin", {}, token);
        setTenants(res.data ?? []);
      } catch (err) {
        pushToast(errorMessage(err, "Gagal memuat daftar tenant"), "error");
      } finally {
        setLoadingTenants(false);
      }
    }
  };

  const confirmMove = async () => {
    if (!moveTarget || !targetTenantId || !token) return;
    setSubmitting(true);
    try {
      await request(
        `/admin/sites/${moveTarget.id}/move`,
        {
          method: "POST",
          body: JSON.stringify({ target_tenant_id: Number(targetTenantId) }),
        },
        token,
      );
      pushToast(locale === "en" ? "Website moved to target tenant" : "Website berhasil dipindahkan", "success");
      setMoveTarget(null);
      await loadSites();
    } catch (err) {
      pushToast(errorMessage(err, locale === "en" ? "Failed to move website" : "Gagal memindahkan website"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rangeLabel = useMemo(() => {
    if (total === 0) return "0";
    const from = page * PAGE_SIZE + 1;
    const to = Math.min(total, (page + 1) * PAGE_SIZE);
    return `${from}–${to} / ${total}`;
  }, [page, total]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    setQuery(search);
  };

  const openLock = (site: AdminSiteItem) => {
    setLockTarget(site);
    setLockReason("");
    setReasonError(false);
  };

  const confirmLock = async () => {
    if (!lockTarget) return;
    if (lockReason.trim().length < 3) {
      setReasonError(true);
      return;
    }
    try {
      setSubmitting(true);
      await request(
        `/admin/sites/${lockTarget.id}/lock`,
        { method: "POST", body: JSON.stringify({ reason: lockReason.trim() }) },
        token,
      );
      pushToast(t("dashboard.adminSites.lockSuccess"), "success");
      setLockTarget(null);
      await loadSites();
    } catch (err) {
      pushToast(errorMessage(err, t("dashboard.adminSites.loadFailed")), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmUnlock = async () => {
    if (!unlockTarget) return;
    try {
      setSubmitting(true);
      await request(
        `/admin/sites/${unlockTarget.id}/unlock`,
        { method: "POST" },
        token,
      );
      pushToast(t("dashboard.adminSites.unlockSuccess"), "success");
      setUnlockTarget(null);
      await loadSites();
    } catch (err) {
      pushToast(errorMessage(err, t("dashboard.adminSites.loadFailed")), "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-muted-foreground gap-4">
        <ShieldOff className="size-12 opacity-40" />
        <p className="text-sm">{t("dashboard.adminSites.accessDenied")}</p>
        {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
    );
  }

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "-";
    }
  };

  const StatusBadge = ({ status }: { status: string }) =>
    status === "published" ? (
      <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        {t("dashboard.adminSites.statusPublished")}
      </Badge>
    ) : (
      <Badge variant="secondary" className="text-muted-foreground">
        {t("dashboard.adminSites.statusDraft")}
      </Badge>
    );

  return (
    <div className="space-y-6">
      <Card className="border-border/40 shadow-sm">
        <CardHeader className="border-b border-border/20 pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg font-bold tracking-tight flex items-center gap-3">
              <ShieldOff className="size-5 text-primary" />
              {t("dashboard.adminSites.title")}
            </CardTitle>
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("dashboard.adminSites.searchPlaceholder")}
                className="pl-9"
                aria-label={t("dashboard.adminSites.searchPlaceholder")}
              />
            </form>
            {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
              {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
          ) : sites.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
              <Globe className="size-10 opacity-30" />
              <p className="text-sm">{t("dashboard.adminSites.emptyTitle")}</p>
              {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
          ) : (
            <>
              {/* Mobile: card layout */}
              <div className="grid gap-3 sm:hidden p-4">
                {sites.map((site) => (
                  <div key={site.id} className="rounded-xl border border-border/30 bg-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{site.name}</div>
                        {isDraftSubdomain(site.subdomain) ? (
                          <div className="text-xs text-muted-foreground truncate">{site.subdomain}</div>
                        ) : (
                          <a
                            href={tenantSiteUrl(site.subdomain)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={t("dashboard.adminSites.viewSite")}
                            className="text-xs text-primary hover:underline inline-flex items-center gap-1 max-w-full"
                          >
                            <span className="truncate">{tenantHost(site.subdomain)}</span>
                            <ExternalLink className="size-3 shrink-0" />
                          </a>
                        )}
                        {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                      <StatusBadge status={site.status} />
                      {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{site.tenant_name}</span>
                      {site.admin_locked && (
                        <Badge variant="destructive">{t("dashboard.adminSites.lockedBadge")}</Badge>
                      )}
                      {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                    {site.admin_locked && site.admin_lock_reason && (
                      <p className="text-xs text-rose-500/90 leading-relaxed">
                        {t("dashboard.adminSites.lockedReason")}: {site.admin_lock_reason}
                      </p>
                    )}
                    <div>
                      {site.admin_locked ? (
                        <Button variant="secondary" size="sm" className="w-full" onClick={() => setUnlockTarget(site)}>
                          <Unlock className="size-3.5 mr-1.5" />
                          {t("dashboard.adminSites.unlock")}
                        </Button>
                      ) : (
                        <Button variant="secondary" size="sm" className="w-full" onClick={() => openLock(site)}>
                          <Lock className="size-3.5 mr-1.5" />
                          {t("dashboard.adminSites.lock")}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" className="w-full mt-2" onClick={() => void openMove(site)}>
                        <ArrowRightLeft className="size-3.5 mr-1.5" />
                        {locale === "en" ? "Move Tenant" : "Pindahkan"}
                      </Button>
                      {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                    {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                ))}
                {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>

              {/* Desktop: table layout */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
                      <th className="px-6 py-4">{t("dashboard.adminSites.thSite")}</th>
                      <th className="px-6 py-4">{t("dashboard.adminSites.thTenant")}</th>
                      <th className="px-6 py-4">{t("dashboard.adminSites.thStatus")}</th>
                      <th className="px-6 py-4 text-right">{t("dashboard.adminSites.thActions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sites.map((site) => (
                      <tr key={site.id} className="border-b border-border/10 hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 font-semibold">
                            {site.name}
                            {site.admin_locked && (
                              <Badge variant="destructive">{t("dashboard.adminSites.lockedBadge")}</Badge>
                            )}
                            {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                          {isDraftSubdomain(site.subdomain) ? (
                            <div className="text-xs text-muted-foreground">{site.subdomain}</div>
                          ) : (
                            <a
                              href={tenantSiteUrl(site.subdomain)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={t("dashboard.adminSites.viewSite")}
                              className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                            >
                              {tenantHost(site.subdomain)}
                              <ExternalLink className="size-3" />
                            </a>
                          )}
                          {site.admin_locked && site.admin_lock_reason && (
                            <div className="text-xs text-rose-500/90 mt-1 max-w-md truncate" title={site.admin_lock_reason}>
                              {t("dashboard.adminSites.lockedReason")}: {site.admin_lock_reason}
                              {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">{site.tenant_name}</div>
                          <div className="text-xs text-muted-foreground">{formatDate(site.updated_at)}</div>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={site.status} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          {site.admin_locked ? (
                            <Button variant="secondary" size="sm" className="text-xs" onClick={() => setUnlockTarget(site)}>
                              <Unlock className="size-3.5 mr-1.5" />
                              {t("dashboard.adminSites.unlock")}
                            </Button>
                          ) : (
                            <Button variant="secondary" size="sm" className="text-xs" onClick={() => openLock(site)}>
                              <Lock className="size-3.5 mr-1.5" />
                              {t("dashboard.adminSites.lock")}
                            </Button>
                          )}
                          <Button variant="outline" size="sm" className="text-xs ml-2" onClick={() => void openMove(site)}>
                            <ArrowRightLeft className="size-3.5 mr-1.5" />
                            {locale === "en" ? "Move" : "Pindahkan"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>

              {/* Pagination */}
              <div className="flex items-center justify-between border-t border-border/20 px-6 py-4">
                <span className="text-xs text-muted-foreground">{rangeLabel}</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    {page + 1} / {totalPages}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                  {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
                {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Lock dialog */}
      <Dialog
        open={lockTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setLockTarget(null);
        }}
        title={t("dashboard.adminSites.lockTitle")}
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setLockTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button variant="destructive" className="flex-1" disabled={submitting} onClick={confirmLock}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : t("dashboard.adminSites.confirmLock")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t("dashboard.adminSites.lockDesc", undefined, { name: lockTarget?.name ?? "" })}
          </p>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t("dashboard.adminSites.reasonLabel")}
            </label>
            <Textarea
              value={lockReason}
              onChange={(e) => {
                setLockReason(e.target.value);
                if (reasonError && e.target.value.trim().length >= 3) setReasonError(false);
              }}
              placeholder={t("dashboard.adminSites.reasonPlaceholder")}
              rows={4}
              error={reasonError ? t("dashboard.adminSites.reasonRequired") : undefined}
            />
            {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
          {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
      </Dialog>

      {/* Unlock dialog */}
      <Dialog
        open={unlockTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setUnlockTarget(null);
        }}
        title={t("dashboard.adminSites.unlockTitle")}
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setUnlockTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting} onClick={confirmUnlock}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : t("dashboard.adminSites.confirmUnlock")}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          {t("dashboard.adminSites.unlockDesc", undefined, { name: unlockTarget?.name ?? "" })}
        </p>
      </Dialog>
      {/* Move site to another tenant dialog */}
      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setMoveTarget(null);
        }}
        title={locale === "en" ? "Move Website to Tenant" : "Pindahkan Website ke Tenant"}
        backdrop="dim"
        size="xl"
        className="max-w-lg"
        footer={
          <>
            <Button variant="ghost" className="flex-1" disabled={submitting} onClick={() => setMoveTarget(null)}>
              {t("dashboard.adminSites.cancel")}
            </Button>
            <Button className="flex-1" disabled={submitting || !targetTenantId} onClick={() => void confirmMove()}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : locale === "en" ? "Move" : "Pindahkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en"
              ? `Move "${moveTarget?.name ?? ""}" (currently in ${moveTarget?.tenant_name ?? ""}) and all its orders, domains, and vouchers to:`
              : `Pindahkan "${moveTarget?.name ?? ""}" (saat ini di ${moveTarget?.tenant_name ?? ""}) beserta pesanan, domain, dan vouchernya ke:`}
          </p>
          {loadingTenants ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <Input
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                placeholder={locale === "en" ? "Filter by name, slug, or email..." : "Cari nama, slug, atau email..."}
              />
              <CustomSelect
                value={targetTenantId}
                onChange={(val) => setTargetTenantId(val)}
                placeholder={locale === "en" ? "Select target tenant..." : "Pilih tenant tujuan..."}
                options={tenants
                  .filter((tn) => {
                    const q = tenantFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      tn.name.toLowerCase().includes(q) ||
                      tn.slug.toLowerCase().includes(q) ||
                      (tn.owner_email ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((tn) => ({
                    value: String(tn.id),
                    label: `${tn.name} (${tn.slug})${tn.owner_email ? ` — ${tn.owner_email}` : ""}`,
                  }))}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
