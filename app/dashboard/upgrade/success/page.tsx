"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import { Loader2, Check, X, ArrowLeft, Zap } from "lucide-react";
import { SparkleIcon } from "@/components/sparkle-icon";
import { Button } from "webjoz-ui";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import { loadPendingUpgradeDraft, clearPendingUpgradeDraft, PendingUpgradeSiteDraft, WIZARD_RESUME_KEY } from "@/components/site-wizard/wizard-persistence";
import { saveDraftAsSite } from "@/lib/save-wizard-draft";
import { clearAllDraftMedia } from "@/lib/draft-media-store";
import { encodeSiteId } from "@/lib/sqids";
import { trackAdEvent } from "@/lib/ad-tracking";

interface Transaction {
  id: number;
  order_id: string;
  gross_amount: number;
  status: string;
  plan_id: number;
  payment_method: string;
  transaction_time: string;
  settlement_time: string;
}

const SETTLEMENT_STATUSES = new Set(["settlement", "capture"]);

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { activeTenant, refresh: refreshTenant } = useActiveTenant();
  const { t, locale } = useI18n();

  const orderId = searchParams.get("order_id");

  const [tx, setTx] = useState<Transaction | null>(null);
  const [settled, setSettled] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [pendingDraft, setPendingDraft] = useState<PendingUpgradeSiteDraft | null>(null);
  const [isSavingSite, setIsSavingSite] = useState(false);
  const settledRef = useRef(false);
  const autoSaveTriggeredRef = useRef(false);
  const tenantRef = useRef(activeTenant);
  tenantRef.current = activeTenant;

  useEffect(() => {
    const draft = loadPendingUpgradeDraft();
    if (draft && draft.businessName) {
      setPendingDraft(draft);
    }
  }, []);

  const handleSavePendingSite = async () => {
    if (!token || !pendingDraft) return;
    // Tenant tujuan: tenant yang kena batas (disimpan saat limit), atau tenant aktif.
    const tenantId = pendingDraft.tenantId ?? activeTenant?.tenant.id;
    if (!tenantId) return;
    try {
      setIsSavingSite(true);

      const siteId = await saveDraftAsSite({
        draft: {
          businessName: pendingDraft.businessName,
          businessType: pendingDraft.businessType,
          businessSubType: pendingDraft.businessSubType,
          description: pendingDraft.description,
          whatsapp: pendingDraft.whatsapp,
          language: pendingDraft.language,
          templateId: pendingDraft.templateId,
          previewContent: pendingDraft.previewContent,
          previewDesignToken: pendingDraft.previewDesignToken,
          previewMediaOriginals: pendingDraft.previewMediaOriginals,
          purpose: pendingDraft.purpose,
          businessArchetype: pendingDraft.businessArchetype,
          logo_url: pendingDraft.logoUrl,
        },
        tenantId,
        token,
      });

      // 3. Clear draft and navigate to editor
      clearPendingUpgradeDraft();
      localStorage.removeItem(WIZARD_RESUME_KEY);
      void clearAllDraftMedia();
      pushToast(t("dashboard.toast.websiteSavedToPro"), "success");
      router.push(`/dashboard/sites/${encodeSiteId(siteId)}`);
    } catch (err: any) {
      pushToast(err.message || (locale === "en" ? "Failed to save the website automatically. Please try again." : "Gagal menyimpan website otomatis. Silakan coba lagi."), "error");
      setIsSavingSite(false);
    }
  };

  // Poll transaction until settlement
  useEffect(() => {
    if (!token || !orderId) return;
    let cancelled = false;

    const poll = async () => {
      for (let i = 0; i < 30; i++) {
        if (cancelled) return;
        try {
          const res = await request<Transaction>(`/payments/order/${orderId}`, {}, token);
          if (SETTLEMENT_STATUSES.has(res.data.status)) {
            if (!cancelled) {
              setTx(res.data);
              setSettled(true);
              settledRef.current = true;
              try {
                const trackedKey = `webjoz_purchase_tracked_${res.data.order_id}`;
                if (!window.localStorage.getItem(trackedKey)) {
                  window.localStorage.setItem(trackedKey, "1");
                  trackAdEvent("purchase", {
                    order_id: res.data.order_id,
                    value: res.data.gross_amount,
                    currency: "IDR",
                    plan_id: res.data.plan_id,
                    payment_method: res.data.payment_method,
                  });
                }
              } catch {
                /* ignore storage/tracking errors */
              }
            }
            return;
          }
        } catch {
          // not found yet — keep polling
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
      if (!cancelled) setError(t("dashboard.upgradeSuccess.confirmTimeout"));
    };

    poll();
    return () => { cancelled = true; };
  }, [token, orderId, t]);

  // Once settled, poll tenant until plan changes
  useEffect(() => {
    if (!settled || !refreshTenant) return;
    let cancelled = false;

    const pollTenant = async () => {
      for (let i = 0; i < 10; i++) {
        if (cancelled) return;
        await refreshTenant();
        // read from ref, which tracks the latest render
        if (tenantRef.current?.tenant?.plan !== "free") {
          if (!cancelled) setConfirmed(true);
          return;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
      if (!cancelled) setConfirmed(true);
    };

    // small delay to let notification propagate
    const timer = setTimeout(pollTenant, 1000);
    return () => { cancelled = true; clearTimeout(timer); };
    // activeTenant not in deps — we use ref to re-read latest value inside the loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, refreshTenant]);

  // Auto-save pending website draft once the upgraded plan is confirmed
  useEffect(() => {
    if (!confirmed || !pendingDraft || !token || autoSaveTriggeredRef.current) return;
    autoSaveTriggeredRef.current = true;
    void handleSavePendingSite();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmed, pendingDraft, token]);

  const isPending = !settled && !error;

  return (
    <div className="max-w-lg mx-auto space-y-6 pt-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition"
      >
        <ArrowLeft className="size-4" /> {t("dashboard.upgradeSuccess.backToDashboard")}
      </Link>

      <div className="bg-card border border-border/60 rounded-3xl p-8 text-center space-y-6 shadow-sm">
        <div className="flex justify-center">
          {isPending ? (
            <div className="size-16 rounded-full bg-amber-500/20 flex items-center justify-center">
              <Loader2 className="size-8 text-amber-400 animate-spin" />
            </div>
          ) : error ? (
            <div className="size-16 rounded-full bg-red-500/20 flex items-center justify-center">
              <X className="size-8 text-red-400" />
            </div>
          ) : (
            <div className="size-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Check className="size-8 text-emerald-400" />
            </div>
          )}
        </div>

        <div className="space-y-1">
          <h1 className={`text-2xl font-bold tracking-tight ${isPending ? "text-amber-400" : error ? "text-red-400" : "text-emerald-400"}`}>
            {isPending ? t("dashboard.upgradeSuccess.pendingTitle") : error ? t("dashboard.upgradeSuccess.errorTitle") : t("dashboard.upgradeSuccess.successTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isPending
              ? t("dashboard.upgradeSuccess.pendingDesc")
              : error
                ? error
                : t("dashboard.upgradeSuccess.successDesc")}
          </p>
        </div>

        {error && (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.location.reload()}
              className="gap-2 rounded-xl"
            >
              {locale === "en" ? "Refresh Status" : "Cek Status Lagi"}
            </Button>
          </div>
        )}

        {tx && settled && (
          <div className="bg-muted/40 border border-border rounded-2xl p-5 space-y-3 text-left">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              {t("dashboard.upgradeSuccess.txDetails")}
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("dashboard.upgradeSuccess.orderIdLabel")}</span>
                <span className="font-mono text-xs text-foreground">{tx.order_id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("dashboard.upgradeSuccess.totalLabel")}</span>
                <span className="font-bold text-foreground">Rp {tx.gross_amount.toLocaleString("id-ID")}</span>
              </div>
              {tx.payment_method && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t("dashboard.upgradeSuccess.methodLabel")}</span>
                  <span className="text-foreground capitalize">{tx.payment_method.replace(/_/g, " ")}</span>
                </div>
              )}
              {tx.transaction_time && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t("dashboard.upgradeSuccess.timeLabel")}</span>
                  <span className="text-foreground">
                    {new Date(tx.transaction_time).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
                      day: "numeric", month: "long", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {settled && (
          <div className="flex flex-col gap-3">
            {pendingDraft && (
              <div className="rounded-2xl border-2 border-amber-500/50 bg-gradient-to-b from-amber-500/15 via-amber-500/5 to-transparent p-5 text-left space-y-3 shadow-lg">
                <div className="flex items-center gap-2 text-amber-400">
                  <SparkleIcon className="w-5 h-5 animate-pulse" />
                  <h3 className="font-bold text-sm sm:text-base text-white">
                    Website "{pendingDraft.businessName}" Siap Disimpan!
                  </h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Website yang Anda buat di wizard tadi siap disimpan ke paket Pro Anda yang baru. Klik tombol di bawah untuk langsung membuka Editor.
                </p>
                <Button
                  onClick={handleSavePendingSite}
                  disabled={isSavingSite}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold shadow-lg shadow-amber-500/25 transition-all text-sm"
                >
                  {isSavingSite ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan Website...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-1.5 fill-black" /> Simpan & Buka di Editor &rarr;
                    </>
                  )}
                </Button>
              </div>
            )}

            <Link
              href="/dashboard"
              onClick={(e) => {
                e.preventDefault();
                // Hard navigation to force tenant store re-fetch
                window.location.href = "/dashboard";
              }}
            >
              <Button variant={pendingDraft ? "secondary" : "default"} className="w-full h-12 rounded-xl font-bold shadow-lg shadow-primary/20">
                <Zap className="size-4 mr-2" /> {t("dashboard.upgradeSuccess.goToDashboard")}
              </Button>
            </Link>
            <Link href="/dashboard/upgrade">
              <Button variant="secondary" className="w-full h-12 rounded-xl font-bold bg-background text-foreground hover:bg-background/80 border border-border/60">
                {t("dashboard.upgradeSuccess.viewOtherPlans")}
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
