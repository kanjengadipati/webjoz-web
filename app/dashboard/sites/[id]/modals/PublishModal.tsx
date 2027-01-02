"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Rocket, Globe, Loader2, ExternalLink, ChevronRight } from "lucide-react";
import { Button, Dialog } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { isReservedSubdomain } from "@/lib/subdomain";
import { BASE_DOMAIN } from "@/lib/site-config";
import ModerationBlock, { type ModerationViolation } from "@/components/moderation-block";
import { SAMPLE_LABEL_KEYS } from "@/lib/sample-content";

export interface PublishModalProps {
  site: {
    name: string;
    subdomain: string;
    design_token?: { layout?: { portfolio_goal?: string | null } } | null;
  };
  /** Hash ID of the site being published (lets the check ignore its own subdomain). */
  siteId?: string;
  /** Contoh pada konten yang sedang diedit; bila kosong (tidak dikirim) diambil dari server. */
  sampleSections?: string[];
  /** `contentVerified`: required user declaration that the content is real; responsibility for accuracy lies with the user. */
  onConfirm: (subdomain: string, contentVerified?: boolean) => void;
  onCancel: () => void;
  loading: boolean;
  violations?: ModerationViolation[];
  onAppealSubmit?: (message: string) => void;
  appealLoading?: boolean;
  appealDone?: boolean;
}

type AvailabilityState = "idle" | "checking" | "available" | "taken" | "reserved" | "invalid" | "error";

interface SubdomainAvailabilityResponse {
  subdomain: string;
  available: boolean;
  reason: "ok" | "invalid" | "reserved" | "taken" | "error";
}

export default function PublishModal({ site, siteId, sampleSections, onConfirm, onCancel, loading, violations, onAppealSubmit, appealLoading, appealDone }: PublishModalProps) {
  const { t, isIndonesian } = useI18n();
  const termsHref = isIndonesian ? "/terms" : "/en/terms";
  const hasModerationBlock = !!violations && violations.length > 0;
  const [subdomain, setSubdomain] = useState(() => {
    if (site.subdomain.startsWith("draft-")) return "";
    return site.subdomain;
  });
  const [agreed, setAgreed] = useState(false);
  const [contentVerified, setContentVerified] = useState(false);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  // Bagian yang masih contoh (tidak ikut tayang) — diambil dari server.
  const [serverSections, setServerSections] = useState<string[]>([]);
  const exampleSections = sampleSections ?? serverSections;
  const hasLocalSections = !!sampleSections;
  useEffect(() => {
    if (hasLocalSections || !siteId || !token || !activeTenantId) return;
    let active = true;
    request<{ sections: string[] }>(
      `/sites/${siteId}/example-sections`,
      { headers: { "X-Tenant-ID": activeTenantId.toString() } },
      token,
    )
      .then((res) => {
        if (active) setServerSections(res.data?.sections ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hasLocalSections, siteId, token, activeTenantId]);
  const exampleLabel = (key: string): string =>
    SAMPLE_LABEL_KEYS[key] ? t(SAMPLE_LABEL_KEYS[key]) : key;
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // Hasil lookup server, disimpan bersama subdomain yang diperiksa agar hasil
  // lama tidak dipakai untuk input baru.
  const [remoteResult, setRemoteResult] = useState<{
    subdomain: string;
    state: Exclude<AvailabilityState, "idle" | "checking">;
  } | null>(null);

  const subdomainRegex = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

  const handleSubdomainChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    setSubdomain(cleaned);
  };

  const isFormatValid = subdomainRegex.test(subdomain);
  const isReserved = isFormatValid && isReservedSubdomain(subdomain);
  const isOwnSubdomain = !!site.subdomain && subdomain === site.subdomain;

  // Cek ketersediaan ke server (debounced) supaya indikator "tersedia" tidak
  // hanya berdasarkan format — duplikat/subdomain terpakai harus tertangkap
  // sebelum user menekan tombol publish.
  useEffect(() => {
    if (!isFormatValid || isReserved || isOwnSubdomain) return;

    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ subdomain });
      if (siteId) params.set("exclude", siteId);
      request<SubdomainAvailabilityResponse>(`/public/subdomain-availability?${params.toString()}`)
        .then((res) => {
          if (!active) return;
          const data = res.data;
          if (!data) {
            setRemoteResult({ subdomain, state: "error" });
            return;
          }
          if (data.available) {
            setRemoteResult({ subdomain, state: "available" });
          } else if (data.reason === "taken") {
            setRemoteResult({ subdomain, state: "taken" });
          } else if (data.reason === "reserved") {
            setRemoteResult({ subdomain, state: "reserved" });
          } else if (data.reason === "invalid") {
            setRemoteResult({ subdomain, state: "invalid" });
          } else {
            setRemoteResult({ subdomain, state: "error" });
          }
        })
        .catch(() => {
          if (active) setRemoteResult({ subdomain, state: "error" });
        });
    }, 450);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [subdomain, isFormatValid, isReserved, isOwnSubdomain, siteId]);

  const availability: AvailabilityState = !isFormatValid
    ? "idle"
    : isReserved
      ? "reserved"
      : isOwnSubdomain
        ? "available"
        : remoteResult && remoteResult.subdomain === subdomain
          ? remoteResult.state
          : "checking";

  const isAvailable = availability === "available";
  const isInputValid = isFormatValid && !isReserved && isAvailable;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isInputValid || !agreed || !contentVerified) {
      setSubmitAttempted(true);
      return;
    }
    onConfirm(subdomain, contentVerified);
  };

  const previewDomain = subdomain.trim() ? `${subdomain.trim().toLowerCase()}.${BASE_DOMAIN}` : "";

  const statusTone = isInputValid
    ? "bg-[#3ddc84]/8 text-emerald-600 dark:text-[#5fe3a0] border border-[#3ddc84]/20"
    : availability === "checking"
      ? "bg-muted/40 text-muted-foreground border border-border"
      : "bg-red-500/8 text-[#ff8a8a] border border-red-500/20";

  let statusIcon = "⚠";
  let statusText = t("dashboard.sites.subdomainInvalidHint");
  if (availability === "available") {
    statusIcon = "✓";
    statusText = t("dashboard.sites.subdomainAvailable", undefined, { url: `https://${previewDomain}` });
  } else if (availability === "checking") {
    statusIcon = "…";
    statusText = t("dashboard.sites.subdomainChecking");
  } else if (availability === "taken") {
    statusText = t("dashboard.sites.subdomainTakenHint");
  } else if (availability === "reserved") {
    statusText = t("dashboard.sites.subdomainReservedHint");
  } else if (availability === "error") {
    statusIcon = "!";
    statusText = t("dashboard.sites.subdomainCheckFailed");
  }

  return (
    <Dialog
      open={!!site}
      onOpenChange={(open) => {
        if (!open && !loading) onCancel();
      }}
      title={t("dashboard.sites.publishTitle")}
      className={hasModerationBlock ? "sm:!max-w-lg" : "sm:!max-w-3xl"}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {loading && (
          <div className="flex items-center gap-3 border border-primary/20 bg-primary/[0.04] rounded-xl px-4 py-3">
            <Loader2 className="w-4.5 h-4.5 animate-spin text-primary shrink-0" />
            <div className="space-y-0.5 min-w-0">
              <p className="text-[12.5px] font-bold text-foreground leading-snug">
                {t("dashboard.sites.publishChecking")}
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {t("dashboard.sites.publishCheckingDesc")}
              </p>
            </div>
          </div>
        )}
        {hasModerationBlock ? (
          <>
            <ModerationBlock
              violations={violations!}
              onAppealSubmit={onAppealSubmit!}
              submitting={appealLoading}
              appealed={appealDone}
            />
            <div className="flex pt-1">
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl h-11 text-sm border-border hover:bg-muted/50"
                onClick={onCancel}
                disabled={appealLoading}
              >
                {t("dashboard.sites.cancel")}
              </Button>
            </div>
          </>
        ) : (
        <>
        {/* Celebration Header Banner */}
        <div className="bg-muted/40 border border-border/70 rounded-2xl p-3.5 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-foreground text-background flex items-center justify-center shrink-0 shadow-xs">
            <Rocket className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-[13.5px] font-bold text-foreground leading-snug">
              {t("dashboard.sites.publishOneStep")}
            </h4>
            <p className="text-[11.5px] text-muted-foreground leading-relaxed mt-0.5">
              {t("dashboard.sites.publishReady", undefined, { name: site.name })}
            </p>
          </div>
        </div>

        {/* Desktop: dua kolom (alamat di kiri, pemeriksaan di kanan) agar tidak perlu scroll panjang. */}
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <div className="min-w-0 space-y-5">
        {/* Subdomain Input Field */}
        <div className="space-y-2">
          <label className="text-[12px] font-bold text-foreground/80 tracking-wide block">
            {t("dashboard.sites.subdomainLabel")}
          </label>
          <div
            className={`flex items-center bg-background border rounded-xl overflow-hidden transition-all duration-200 ${
              subdomain && !isInputValid
                ? "border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.15)] bg-red-500/[0.01]"
                : subdomain && isAvailable
                  ? "border-[#3ddc84]/50 shadow-[0_0_10px_rgba(61,220,132,0.15)] bg-[#3ddc84]/[0.01]"
                  : "border-border hover:border-border focus-within:border-primary/60 focus-within:shadow-[0_0_12px_color-mix(in_srgb,var(--primary)_20%,transparent)]"
            }`}
          >
            <input
              type="text"
              value={subdomain}
              onChange={handleSubdomainChange}
              disabled={loading}
              placeholder={t("dashboard.sites.subdomainPlaceholder")}
              maxLength={30}
              className="flex-1 bg-transparent px-4 py-2.5 text-[14px] text-foreground outline-none placeholder:text-muted-foreground min-w-0 font-medium"
              autoFocus
            />
            <span className="px-3 py-2.5 text-[13px] text-primary font-mono font-bold shrink-0 border-l border-border/70 bg-muted/30 select-none">
              .{BASE_DOMAIN}
            </span>
          </div>

          {previewDomain && (
            <div className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium transition-all ${statusTone}`}>
              <span className="shrink-0 text-[13px] font-bold">{statusIcon}</span>
              <span className="truncate leading-none">{statusText}</span>
            </div>
          )}

          <p className="text-[11px] text-muted-foreground leading-relaxed mx-0.5">
            {t("dashboard.sites.subdomainHint")}
          </p>
        </div>

        {/* Custom Domain banner - only shown if site is already live on a subdomain */}
        {site.subdomain && !site.subdomain.startsWith("draft-") && (
          <div className="bg-muted/35 border border-border/70 hover:border-border rounded-2xl p-3.5 flex items-center gap-3 transition-colors">
            <div className="w-9 h-9 rounded-full bg-background border border-border flex items-center justify-center shrink-0 text-foreground">
              <Globe className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <h5 className="text-[12.5px] font-bold text-foreground flex items-center gap-2 leading-none">
                {t("dashboard.sites.connectCustomDomain")}
                <span className="text-[9px] px-2 py-0.5 bg-foreground text-background rounded-full font-extrabold uppercase shrink-0 tracking-wider">
                  {t("dashboard.pro")}
                </span>
              </h5>
              <p className="text-[11.5px] text-muted-foreground leading-relaxed">
                {t("dashboard.sites.customDomainDescPre")}{" "}
                <Link
                  href="/dashboard/domains"
                  className="inline-flex items-center gap-0.5 text-foreground font-semibold hover:underline underline-offset-2 transition-colors"
                  onClick={onCancel}
                >
                  {t("dashboard.sites.customDomainLink")}
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </p>
            </div>
          </div>
        )}

        </div>
        <div className="min-w-0 space-y-5">
        {exampleSections.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3.5 space-y-1.5">
            <p className="text-[12px] font-semibold text-foreground/90 leading-snug">
              {t("dashboard.sites.publishExamplesTitle")}
            </p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {t("dashboard.sites.publishExamplesDesc")}
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-[11.5px] text-foreground/80">
              {exampleSections.map((k) => (
                <li key={k}>{exampleLabel(k)}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Pengingat untuk situs personal brand (bisa saja profil politik). Tidak memblokir. */}
        {site.design_token?.layout?.portfolio_goal === "brand" && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3.5 text-[11.5px] text-foreground/80 leading-relaxed">
            {t("dashboard.sites.publishProfileNotice")}
          </p>
        )}

        {/* Verification & Terms Agreement Checklist */}
        <div className="space-y-1">
          <div
            className={`border rounded-xl bg-card divide-y divide-border/60 overflow-hidden transition-colors ${
              submitAttempted && (!contentVerified || !agreed)
                ? "border-red-500/50"
                : "border-border/70"
            }`}
          >
            {/* 1. Content authenticity declaration */}
            <label
              className={`flex items-start gap-3 p-3.5 transition-colors select-none ${
                submitAttempted && !contentVerified
                  ? "bg-red-500/[0.04]"
                  : "hover:bg-muted/30"
              } ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
            >
              <input
                type="checkbox"
                checked={contentVerified}
                disabled={loading}
                onChange={(e) => {
                  setContentVerified(e.target.checked);
                  if (e.target.checked) setSubmitAttempted(false);
                }}
                className="w-4 h-4 mt-0.5 accent-primary rounded shrink-0 cursor-pointer"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-[12px] font-medium text-foreground/80 leading-snug">
                  {t("dashboard.sites.publishContentVerified")}
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {t("dashboard.sites.publishContentVerifiedDesc")}
                </p>
              </div>
            </label>

            {/* 2. Terms & Conditions Acceptance */}
            <label
              className={`flex items-start gap-3 p-3.5 transition-colors select-none ${
                submitAttempted && !agreed
                  ? "bg-red-500/[0.04]"
                  : "hover:bg-muted/30"
              } ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
            >
              <input
                type="checkbox"
                checked={agreed}
                disabled={loading}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  if (e.target.checked) setSubmitAttempted(false);
                }}
                className="w-4 h-4 mt-0.5 accent-primary rounded shrink-0 cursor-pointer"
              />
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-foreground/80 leading-snug">
                  {t("dashboard.sites.publishTermsTitle")}{" "}
                  <Link
                    href={termsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#3ddc84] dark:text-[#5fe3a0] underline underline-offset-4 decoration-[#3ddc84]/40 hover:decoration-[#3ddc84] hover:text-white transition-colors inline-flex items-center gap-1"
                  >
                    <span>{t("dashboard.sites.publishTermsLink")}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-80" />
                  </Link>
                </p>
              </div>
            </label>
          </div>
          {submitAttempted && !agreed && (
            <p className="text-[11px] text-red-500 ml-1">
              {t("dashboard.sites.publishTermsRequired")}
            </p>
          )}
        </div>

        </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="flex-1 sm:flex-none sm:min-w-36 rounded-full h-11 text-sm border-border hover:bg-muted/50"
            onClick={onCancel}
            disabled={loading}
          >
            {t("dashboard.sites.cancel")}
          </Button>
          <Button
            type="submit"
            className="flex-1 sm:flex-none sm:min-w-52 rounded-full h-11 text-[13.5px] font-bold bg-foreground text-background hover:opacity-90 border-0 transition-all flex items-center justify-center gap-2"
            disabled={loading || !isInputValid || !agreed || !contentVerified}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("dashboard.sites.launching")}
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4" />
                {t("dashboard.sites.launchWebsite")}
              </>
            )}
          </Button>
        </div>
        </>
        )}
      </form>
    </Dialog>
  );
}
