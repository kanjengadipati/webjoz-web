"use client";

import React, { useEffect, useState, Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuthToken, useAuthReady } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { SiteWizard } from "@/components/site-wizard";
import { request } from "@/lib/api/client";
import { buildFullContent } from "@/lib/build-full-content";
import { materializeContentMedia } from "@/lib/materialize-content-media";
import { materializeDraftMedia, stripPendingMedia, clearAllDraftMedia } from "@/lib/draft-media-store";
import { decodeDesignTokenParam } from "@/lib/design-token-library";
import { WIZARD_RESUME_KEY, loadWizardSnapshot } from "@/components/site-wizard/wizard-persistence";
import { encodeSiteId } from "@/lib/sqids";
import { uploadImageFile } from "@/components/file-upload";
import { captureAttributionParams, trackAdEvent } from "@/lib/ad-tracking";
import { preloadMoodSvgs } from "@/components/site-wizard/mood-card";
import { acquireLock, refreshLock, releaseLock } from "@/lib/save-lock";

const PENDING_KEY = "webjoz_pending_wizard_data";
const SAVE_LOCK_KEY = "webjoz_save_in_progress";
const PENDING_SITE_KEY = "webjoz_pending_created_site";
const SAVE_ATTEMPTS_KEY = "webjoz_pending_save_attempts";
const MAX_SAVE_ATTEMPTS = 3;
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const readCreatedSite = (businessName: string): { siteId: string; tenantId: number } | null => {
  try {
    const raw = localStorage.getItem(PENDING_SITE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v?.businessName === businessName && v?.siteId && v?.tenantId
      ? { siteId: String(v.siteId), tenantId: Number(v.tenantId) }
      : null;
  } catch {
    return null;
  }
};

function PublicWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pushToast } = useToast();
  const { t } = useI18n();
  const token = useAuthToken();
  const authReady = useAuthReady();
  const { activeTenantId, memberships, createTenant, resolveBusinessTenant, loading: tenantLoading } = useActiveTenant();

  const isSaveAction = searchParams.get("action") === "save";
  const initialBusinessType = searchParams.get("businessType") || undefined;
  const initialBusinessSubType = searchParams.get("businessSubType") || undefined;
  const refParam = searchParams.get("ref") || searchParams.get("referral_code");

  // Design token dipilih dari galeri landing page — dipakai sebagai starting
  // point visual di wizard (seed preview + design_token hint ke backend).
  const dtParam = searchParams.get("dt");
  const initialDesignToken = useMemo(
    () => (dtParam ? decodeDesignTokenParam(dtParam) : null),
    [dtParam]
  );

  const [activeReferralCode, setActiveReferralCode] = useState<string>("");

  useEffect(() => {
    preloadMoodSvgs();
    captureAttributionParams();
    if (!isSaveAction) {
      trackAdEvent("view_create", {
        business_type: initialBusinessType,
        business_sub_type: initialBusinessSubType,
      });
    }
    const hasDraft =
      !!localStorage.getItem(PENDING_KEY) || !!localStorage.getItem("webjoz_pending_upgrade_site");
    if (!hasDraft) void clearAllDraftMedia(); // tidak ada draft yang butuh media → buang semua
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (refParam && typeof window !== "undefined") {
      localStorage.setItem("webjoz_referral_code", refParam);
      setActiveReferralCode(refParam);
    } else if (typeof window !== "undefined") {
      const saved = localStorage.getItem("webjoz_referral_code");
      if (saved) setActiveReferralCode(saved);
    }
  }, [refParam]);

  // We track save state reactively to URL param changes
  const [pendingSave, setPendingSave] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [autoSaveError, setAutoSaveError] = useState("");
  // NOTE: intentionally NOT using useRef here — Suspense can unmount+remount the
  // component, which resets useRef to false and causes doSave() to run twice.
  // Using localStorage as a persistent lock that survives remounts.

  useEffect(() => {
    document.documentElement.classList.add("webjoz-wizard-active");
    document.body.classList.add("webjoz-wizard-active");

    return () => {
      document.documentElement.classList.remove("webjoz-wizard-active");
      document.body.classList.remove("webjoz-wizard-active");
    };
  }, []);

  // Whenever the URL changes to include ?action=save, trigger the save intent
  useEffect(() => {
    if (isSaveAction) {
      setPendingSave(true);
      setAutoSaving(true);
    }
  }, [isSaveAction]);

  // ── Auto-save after login redirect ────────────────────────────────────────
  // When user comes back from login with ?action=save, auto-save the pending
  // wizard data and redirect directly to the newly created site editor.
  useEffect(() => {
    if (!pendingSave) return;
    if (!authReady) return;
    if (!token) {
      // Auth is ready but user is not logged in — the loading screen would otherwise
      // spin forever. Check if there's still pending wizard data to save.
      const hasPendingData =
        !!localStorage.getItem(PENDING_KEY) ||
        !!localStorage.getItem("webjoz_pending_upgrade_site") ||
        !!(loadWizardSnapshot()?.businessName);

      setAutoSaving(false);
      setPendingSave(false);

      if (hasPendingData) {
        // Still have data to save — send to login so they can authenticate and come back
        localStorage.setItem("webjoz_login_redirect", "/create?action=save");
        router.replace("/login");
      } else {
        // No pending data (already saved or cleared) — just show the wizard
        router.replace("/create");
      }
      return;
    }
    // Wait for tenant to finish loading (we need activeTenantId or createTenant)
    if (tenantLoading) return;

    // Acquire a cross-render save lock BEFORE any async work.
    // localStorage survives Suspense unmount/remount; useRef does not.
    // Lock berstempel waktu: proses lain yang masih aktif ditolak, lock yatim
    // (tab ditutup di tengah simpan) kedaluwarsa otomatis.
    if (!acquireLock(localStorage, SAVE_LOCK_KEY)) return;

    // Clean up the URL immediately so refresh doesn't re-trigger
    window.history.replaceState(null, "", "/create");

    let raw = localStorage.getItem(PENDING_KEY) || localStorage.getItem("webjoz_pending_upgrade_site");
    let pending: Record<string, any> | null = null;
    if (raw) {
      try {
        pending = JSON.parse(raw);
      } catch {
        /* ignore parse error */
      }
    }

    // Robust fallback: if PENDING_KEY was empty or missing, recover from wizard resume snapshot
    if (!pending || !pending.businessName) {
      const snapshot = loadWizardSnapshot();
      if (snapshot && snapshot.businessName && (snapshot.preview?.content || snapshot.chat?.description)) {
        pending = {
          businessName: snapshot.businessName,
          businessType: snapshot.chat?.businessType,
          businessSubType: snapshot.chat?.businessSubType,
          description: snapshot.chat?.description,
          whatsapp: snapshot.chat?.whatsapp,
          service_area: snapshot.chat?.serviceArea,
          mood: snapshot.chat?.mood,
          language: snapshot.chat?.siteLanguage || "id",
          templateId: snapshot.preview?.templateId,
          previewContent: snapshot.preview?.content,
          previewDesignToken: snapshot.preview?.designToken,
        };
      }
    }

    if (!pending || !pending.businessName) {
      // No pending wizard data found
      releaseLock(localStorage, SAVE_LOCK_KEY);
      router.replace("/dashboard/sites");
      setPendingSave(false);
      setAutoSaving(false);
      return;
    }

    // Buang draft yang sudah terlalu lama (hindari simpan data basi).
    if (pending.savedAt && Date.now() - Number(pending.savedAt) > DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(PENDING_KEY);
      localStorage.removeItem(PENDING_SITE_KEY);
      localStorage.removeItem(SAVE_ATTEMPTS_KEY);
      void clearAllDraftMedia();
      releaseLock(localStorage, SAVE_LOCK_KEY);
      router.replace("/dashboard/sites");
      setPendingSave(false);
      setAutoSaving(false);
      return;
    }

    const attempts = Number(localStorage.getItem(SAVE_ATTEMPTS_KEY) || "0") + 1;
    localStorage.setItem(SAVE_ATTEMPTS_KEY, String(attempts));

    const doSave = async () => {
      setAutoSaving(true);
      setAutoSaveError("");
      const heartbeat = window.setInterval(() => refreshLock(localStorage, SAVE_LOCK_KEY), 10_000);
      try {
        let tenantId: number | null = null;
        let siteId: string;

        // 1. Create site entry (lewati bila situs sudah dibuat pada percobaan sebelumnya)
        const existingSite = readCreatedSite(pending.businessName);
        if (existingSite) {
          siteId = existingSite.siteId;
          tenantId = existingSite.tenantId;
        } else {
          if (resolveBusinessTenant) {
            tenantId = await resolveBusinessTenant(pending.businessName);
          } else {
            const currentId = activeTenantId ? Number(activeTenantId) : null;
            tenantId = currentId;
            if (!tenantId && memberships && memberships.length > 0) {
              tenantId = Number(memberships[0].tenant.id);
            }
          }
          if (!tenantId) throw new Error("Workspace tidak ditemukan.");

          const subdomain =
            pending.businessName.toLowerCase().replace(/[^a-z0-9-]/g, "") +
            "-" +
            Math.floor(Math.random() * 9000 + 1000);

          // Create site entry (no AI re-generation!)
          try {
            const createRes = await request<any>(
              "/sites",
              {
                method: "POST",
                headers: { "X-Tenant-ID": tenantId.toString() },
                body: JSON.stringify({
                  name: pending.businessName,
                  template_id: pending.templateId || "TEMPLATE_DYNAMIC",
                  subdomain,
                  language: pending.language || "id",
                }),
              },
              token
            );
            siteId = createRes.data.id;
          } catch (err: any) {
            // If existing tenant is at its site limit, auto-create a new tenant and retry
            if (err.code === "ERR_SITE_LIMIT" && createTenant) {
              const slug =
                pending.businessName.toLowerCase().replace(/[^a-z0-9-]/g, "") +
                "-" +
                Math.floor(Math.random() * 1000);
              const created = await createTenant(pending.businessName, slug);
              if (!created?.id) throw new Error("Gagal membuat workspace baru.");
              const subdomain2 =
                pending.businessName.toLowerCase().replace(/[^a-z0-9-]/g, "") +
                "-" +
                Math.floor(Math.random() * 9000 + 1000);
              const retryRes = await request<any>(
                "/sites",
                {
                  method: "POST",
                  headers: { "X-Tenant-ID": created.id.toString() },
                  body: JSON.stringify({
                    name: pending.businessName,
                    template_id: pending.templateId || "TEMPLATE_DYNAMIC",
                    subdomain: subdomain2,
                    language: pending.language || "id",
                  }),
                },
                token
              );
              siteId = retryRes.data.id;
              tenantId = created.id;
            } else {
              throw err;
            }
          }
          localStorage.setItem(PENDING_SITE_KEY, JSON.stringify({
            businessName: pending.businessName,
            siteId,
            tenantId,
          }));
        }
        // 2. Restore the AI-generated content from localStorage (saved before login)
        // PENTING: pending.previewContent itu konten mentah dari AI/stream — bisa ada
        // field kosong. Jalankan buildFullContent dulu, sama seperti yang dipakai untuk
        // preview di wizard, supaya site yang baru dibuat tidak kosong di Editor.
        if (pending.previewContent) {
          let logoForSave =
            pending.logo_url ||
            pending.previewContent?.header?.logo_url ||
            pending.previewContent?.seo?.favicon_url;

          if (logoForSave?.startsWith("data:")) {
            try {
              const blob = await (await fetch(logoForSave)).blob();
              const ext = blob.type === "image/svg+xml" ? "svg"
                : blob.type === "image/webp" ? "webp"
                : blob.type === "image/jpeg" ? "jpg"
                : "png";
              logoForSave = await uploadImageFile(
                new File([blob], `brand-logo.${ext}`, { type: blob.type || "image/png" }),
                { maxWidth: 512, maxHeight: 512 }
              );
            } catch (e) {
              console.warn("[create] failed to upload pending logo, omitting base64", e);
              logoForSave = null;
            }
          }

          // 1) Upload gambar draft yang sempat disimpan di IndexedDB sebelum
          //    user diarahkan login (blob URL tidak selamat melewati redirect).
          const draftMat = await materializeDraftMedia(
            pending.previewContent,
            pending.previewMediaOriginals ?? {}
          );
          // 2) Materialize blob URL preview lokal (jalur tanpa redirect) bila ada.
          //    Fallback ke gambar AI asli (previewDesignToken tidak punya content, tapi
          //    pending.previewContent sebelum edit tidak tersimpan terpisah).
          const matResult = await materializeContentMedia(draftMat.content, pending.previewContent);
          const failedImages = matResult.failed + draftMat.failed;
          if (failedImages > 0) {
            console.warn("[create] Beberapa gambar gagal di-upload, fallback ke gambar AI:", failedImages);
            pushToast(t("dashboard.toast.imagesUploadFailed", undefined, { count: String(failedImages) }), "info");
          }
          let contentForSave = matResult.content;
          // 3) Jangan biarkan sentinel/blob yang gagal diproses lolos ke server.
          contentForSave = stripPendingMedia(contentForSave);

          const enrichedContent = buildFullContent(
            { content: contentForSave, design_token: pending.previewDesignToken, logo_url: logoForSave },
            pending.businessName,
            pending.businessSubType || pending.businessType,
            pending.description || "",
            pending.whatsapp || ""
          );
          if (logoForSave && !logoForSave.startsWith("data:")) {
            if (enrichedContent.header) enrichedContent.header.logo_url = logoForSave;
            if (enrichedContent.seo) enrichedContent.seo.favicon_url = logoForSave;
          }
          await request(
            `/sites/${siteId}/content`,
            {
              method: "PUT",
              headers: { "X-Tenant-ID": tenantId.toString() },
              body: JSON.stringify({
                content: enrichedContent,
                design_token: pending.previewDesignToken || {},
              }),
            },
            token
          );
        }

        localStorage.removeItem(PENDING_KEY);
        localStorage.removeItem(WIZARD_RESUME_KEY);
        localStorage.removeItem("webjoz_login_redirect");
        localStorage.removeItem(PENDING_SITE_KEY);
        localStorage.removeItem(SAVE_ATTEMPTS_KEY);
        releaseLock(localStorage, SAVE_LOCK_KEY); // release lock after successful save
        void clearAllDraftMedia();

        // Redirect langsung ke editor website yang baru dibuat
        trackAdEvent("site_saved", {
          business_type: pending.businessType,
          business_sub_type: pending.businessSubType,
          mood: pending.mood,
          template_id: pending.templateId,
          language: pending.language,
        });
        router.push(`/dashboard/sites/${encodeSiteId(siteId)}`);
      } catch (err: any) {
        console.error(err);
        const msg = err.message || "Gagal menyimpan website. Silakan coba lagi.";
        pushToast(msg, "error");
        setAutoSaveError(msg);
        setAutoSaving(false);
        setPendingSave(false);
        releaseLock(localStorage, SAVE_LOCK_KEY);
        // Hanya putus redirect login agar tidak berputar balik ke /create.
        // PENDING_KEY, PENDING_SITE_KEY, dan media draft SENGAJA dipertahankan untuk "Coba Lagi".
        localStorage.removeItem("webjoz_login_redirect");
      } finally {
        window.clearInterval(heartbeat);
      }
    };

    doSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSave, authReady, token, tenantLoading]);

  // ── Auth redirect handler (called from wizard) ────────────────────────────
  const handleNeedAuth = () => {
    pushToast(t("dashboard.toast.loginRequired"), "info");
    // Use window.location.replace (not router.push/replace) because Next.js App Router's
    // router.replace doesn't reliably replace native browser history entries.
    // window.location.replace() is guaranteed by the browser spec to remove /create
    // from the history stack, so pressing Back from /login returns to / (landing).
    window.location.replace(`/login?redirect=${encodeURIComponent("/create?action=save")}`);
  };

  // ── Auto-save loading screen ──────────────────────────────────────────────
  if (autoSaving) {
    return <AutoSaveScreen />;
  }

  // ── Error state after failed auto-save ───────────────────────────────────
  if (autoSaveError) {
    const attempts = Number(
      typeof window !== "undefined" ? localStorage.getItem(SAVE_ATTEMPTS_KEY) || "0" : "0"
    );
    const canRetry = attempts < MAX_SAVE_ATTEMPTS;
    return (
      <div
        className="min-h-screen text-white flex flex-col items-center justify-center gap-6 px-6"
        style={{ background: "linear-gradient(160deg, #090d1f 0%, #05070f 100%)" }}
      >
        <div className="text-center space-y-3 max-w-sm">
          <p className="text-4xl">😔</p>
          <p className="text-white font-bold text-lg">{t("dashboard.create.saveFailedTitle")}</p>
          <p className="text-slate-400 text-sm">{autoSaveError}</p>
        </div>
        <div className="flex gap-3 flex-wrap justify-center">
          {canRetry && (
            <button
              onClick={() => {
                // reset state lalu picu ulang efek simpan (toggle agar dependency berubah)
                setAutoSaveError("");
                setPendingSave(false);
                setTimeout(() => setPendingSave(true), 0);
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 transition-all"
            >
              {t("dashboard.create.retrySave")}
            </button>
          )}
          <button
            onClick={() => {
              localStorage.removeItem(PENDING_KEY);
              localStorage.removeItem(WIZARD_RESUME_KEY);
              localStorage.removeItem("webjoz_pending_upgrade_site");
              localStorage.removeItem("webjoz_login_redirect");
              localStorage.removeItem(PENDING_SITE_KEY);
              localStorage.removeItem(SAVE_ATTEMPTS_KEY);
              void clearAllDraftMedia();
              setAutoSaveError("");
              router.push("/create");
            }}
            className="px-5 py-2.5 rounded-xl border border-slate-600 text-slate-300 text-sm hover:bg-slate-800 transition-all"
          >
            {t("dashboard.create.recreateSite")}
          </button>
          <button
            onClick={() => {
              localStorage.removeItem(PENDING_KEY);
              localStorage.removeItem(WIZARD_RESUME_KEY);
              localStorage.removeItem("webjoz_pending_upgrade_site");
              localStorage.removeItem("webjoz_login_redirect");
              localStorage.removeItem(PENDING_SITE_KEY);
              localStorage.removeItem(SAVE_ATTEMPTS_KEY);
              void clearAllDraftMedia();
              router.push("/dashboard/sites");
            }}
            className="px-5 py-2.5 rounded-xl border border-slate-600 text-slate-300 text-sm hover:bg-slate-800 transition-all"
          >
            {t("dashboard.create.goDashboard")}
          </button>
        </div>
      </div>
    );
  }

  // ── Main wizard page ──────────────────────────────────────────────────────
  return (
    <div
      className="dark fixed left-0 top-0 w-screen overflow-hidden bg-[#0d0f14] flex flex-col text-foreground"
      style={{ height: "var(--webjoz-app-height, 100dvh)" }}
    >
      <SiteWizard
        mode="public"
        token={token}
        authReady={authReady}
        tenantLoading={tenantLoading}
        activeTenantId={activeTenantId}
        memberships={memberships}
        createTenant={createTenant}
        resolveBusinessTenant={resolveBusinessTenant}
        onNeedAuth={handleNeedAuth}
        initialBusinessType={initialBusinessType}
        initialBusinessSubType={initialBusinessSubType}
        initialDesignToken={initialDesignToken ?? undefined}
      />
    </div>
  );
}

export default function PublicWizardPage() {
  return (
    <Suspense fallback={<WizardLoadingScreen />}>
      <PublicWizardContent />
    </Suspense>
  );
}

function WizardLoadingScreen() {
  // Hanya tampilkan "Resuming..." jika ada snapshot resume yang valid.
  // Jika tidak ada (flow generate baru), render null — skeleton wizard
  // sudah ditangani oleh komponen di dalam chunk.
  const [isResume] = React.useState(() => {
    try {
      const raw = localStorage.getItem(WIZARD_RESUME_KEY);
      if (!raw) return false;
      const idx = raw.indexOf('"chatStage"');
      if (idx === -1) return false;
      const slice = raw.slice(idx + 12, idx + 40);
      const match = slice.match(/"([^"]+)"/);
      const stage = match?.[1];
      return Boolean(stage && stage !== "name");
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    if (!isResume) return;
    let raf: number;
    let current = 0;
    const targets = [30, 55, 72];
    let targetIdx = 0;
    const tick = () => {
      const target = targets[targetIdx] ?? 72;
      const speed = current < 30 ? 0.9 : current < 55 ? 0.35 : 0.12;
      current = current + (target - current) * speed;
      if (Math.abs(current - target) < 0.3) {
        current = target;
        if (targetIdx < targets.length - 1) {
          targetIdx++;
          setTimeout(() => { raf = requestAnimationFrame(tick); }, 400);
          return;
        }
        setProgress(current);
        return;
      }
      setProgress(current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isResume]);

  if (!isResume) return null;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-6"
      style={{ background: "#000" }}
    >
      <p
        className="text-[clamp(2.5rem,8vw,5rem)] font-black tracking-tight text-white leading-none select-none"
        style={{
          textShadow: "0 0 40px rgba(255,255,255,0.55), 0 0 80px rgba(255,255,255,0.2)",
        }}
      >
        Resuming...
      </p>
      <div className="w-[min(360px,70vw)] h-[3px] rounded-full bg-white/15 overflow-hidden">
        <div
          className="h-full rounded-full bg-white/70 transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

// ── AutoSaveScreen ────────────────────────────────────────────────────────────
function AutoSaveScreen() {
  const [step, setStep] = React.useState(0);
  const [progress, setProgress] = React.useState(8);

  // Step timing: step 0 starts immediately, step 1 after 1.2s, step 2 after 3.5s
  React.useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 1200);
    const t2 = setTimeout(() => setStep(2), 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // Smooth progress bar: fast to 60%, slows down, never reaches 100 until done
  React.useEffect(() => {
    const targets = [60, 80, 92];
    const target = targets[step] ?? 92;
    let raf: number;
    const tick = () => {
      setProgress((prev) => {
        const next = prev + (target - prev) * 0.06;
        if (Math.abs(next - target) < 0.3) return target;
        raf = requestAnimationFrame(tick);
        return next;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step]);

  const steps = [
    "Konten website disiapkan",
    "Menyimpan data website...",
    "Menyelesaikan proses...",
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center px-6">
      {/* Illustration */}
      <div className="relative mb-10 flex items-end justify-center gap-3">
        {/* Browser window */}
        <div className="relative w-44 h-32 rounded-xl bg-[#1a1a1a] border border-white/10 shadow-2xl overflow-hidden">
          {/* Title bar */}
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.07]">
            <div className="w-2 h-2 rounded-full bg-white/20" />
            <div className="w-2 h-2 rounded-full bg-white/20" />
            <div className="w-2 h-2 rounded-full bg-white/20" />
          </div>
          {/* Content skeleton */}
          <div className="p-3 space-y-2">
            <div className="flex gap-2">
              <div className="w-14 h-10 rounded-md bg-white/10 flex items-center justify-center shrink-0">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="1" y="1" width="14" height="14" rx="2" stroke="white" strokeOpacity="0.3" strokeWidth="1.2"/>
                  <path d="M1 10l4-3 3 2.5 3-4 4 4.5" stroke="white" strokeOpacity="0.3" strokeWidth="1.2" strokeLinejoin="round"/>
                  <circle cx="5" cy="5.5" r="1.5" fill="white" fillOpacity="0.3"/>
                </svg>
              </div>
              <div className="flex-1 space-y-1.5 pt-0.5">
                <div className="h-2 rounded-full bg-white/15 w-full" />
                <div className="h-2 rounded-full bg-white/10 w-4/5" />
                <div className="h-2 rounded-full bg-white/10 w-3/5" />
              </div>
            </div>
            <div className="h-2 rounded-full bg-white/[0.07] w-full" />
            <div className="h-2 rounded-full bg-white/[0.07] w-5/6" />
          </div>
          {/* Shimmer overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent animate-skeleton-shimmer" />
        </div>

        {/* Cloud upload icon */}
        <div className="mb-2 w-14 h-14 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-xl flex items-center justify-center">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M20.5 18.5A5 5 0 0018 9h-1.26A8 8 0 104 17.74" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 14v8M11 17l3-3 3 3" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {/* Sparkles */}
        <div className="absolute -top-2 left-8 text-white/30 text-xs animate-pulse">✦</div>
        <div className="absolute top-0 right-6 text-white/20 text-[10px] animate-pulse delay-300">✦</div>
      </div>

      {/* Title */}
      <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 text-center">
        Menyimpan website kamu
      </h1>
      <p className="text-sm text-white/50 mb-8 text-center">
        Sebentar lagi. Kami sedang menyimpan semua perubahan.
      </p>

      {/* Progress bar */}
      <div className="w-full max-w-sm mb-6">
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-white transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Steps checklist */}
      <div className="w-full max-w-sm rounded-2xl bg-white/[0.04] border border-white/[0.07] overflow-hidden mb-8">
        {steps.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <div
              key={i}
              className={`flex items-center gap-3 px-4 py-3 border-b border-white/[0.05] last:border-0 transition-all duration-300 ${
                done ? "opacity-100" : active ? "opacity-100" : "opacity-35"
              }`}
            >
              {/* Icon */}
              <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                done
                  ? "bg-white"
                  : active
                  ? "border-2 border-white/60"
                  : "border-2 border-white/20"
              }`}>
                {done ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="#0a0a0a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : active ? (
                  <div className="w-2 h-2 rounded-full bg-white/60 animate-pulse" />
                ) : null}
              </div>
              <span className={`text-sm ${done ? "text-white/70" : active ? "text-white font-medium" : "text-white/40"}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer note */}
      <div className="flex items-center gap-1.5 text-white/30 text-xs">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2"/>
          <path d="M7 6.5v3.5M7 4.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
        Jangan tutup halaman ini.
      </div>
    </div>
  );
}
