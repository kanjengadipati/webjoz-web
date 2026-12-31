"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Copy, CreditCard, Loader2, Lock, Plug, Save, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CustomSelect } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { usePermissions } from "@/hooks/use-permissions";
import { useConfirm } from "@/components/confirm-dialog";

interface GatewayState {
  configured: boolean;
  environment: "sandbox" | "production";
  merchant_id: string;
  client_key: string;
  server_key_hint: string;
  enabled: boolean;
  last_test_ok: boolean;
  last_tested_at: string | null;
  webhook_url: string;
}

const INPUT = "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm";

/**
 * Seller connects their OWN Midtrans account. Buyers then pay the seller
 * directly; Webjoz never holds the money. The server key is write-only: the API
 * only ever returns a masked hint.
 */
export function PaymentGatewayCard({ siteId }: { siteId: number }) {
  const confirm = useConfirm();
  const { t } = useI18n();
  const token = useAuthToken();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const { pushToast } = useToast();
  const { profile } = usePermissions();
  const headers = { "X-Tenant-ID": activeTenantId?.toString() ?? "" };
  const plan = activeTenant?.tenant?.plan;
  const isSuperAdmin = profile?.role === "superadmin";
  const paid = isSuperAdmin || (!!plan && plan !== "free");

  const [state, setState] = useState<GatewayState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"save" | "test" | "toggle" | "delete" | null>(null);
  const [environment, setEnvironment] = useState<"sandbox" | "production">("sandbox");
  const [merchantId, setMerchantId] = useState("");
  const [clientKey, setClientKey] = useState("");
  const [serverKey, setServerKey] = useState("");

  const apply = useCallback((g: GatewayState) => {
    setState(g);
    setEnvironment(g.environment);
    setMerchantId(g.merchant_id ?? "");
    setClientKey(g.client_key ?? "");
    setServerKey("");
  }, []);

  useEffect(() => {
    if (!token || !activeTenantId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await request<GatewayState>(`/sites/${siteId}/payment-gateway`, { headers }, token);
        if (!cancelled && res.data) apply(res.data);
      } catch {
        // Section is optional; stay hidden-empty on failure.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeTenantId, siteId]);

  const call = async (kind: NonNullable<typeof busy>, fn: () => Promise<GatewayState | null>, okMsg?: string) => {
    setBusy(kind);
    try {
      const g = await fn();
      if (g) apply(g);
      if (okMsg) pushToast(okMsg, "success");
    } catch (err: any) {
      pushToast(err?.message || t("dashboard.paymentGateway.genericError", "Terjadi kesalahan"), "error");
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    call(
      "save",
      async () =>
        (
          await request<GatewayState>(
            `/sites/${siteId}/payment-gateway`,
            {
              method: "PUT",
              headers,
              body: JSON.stringify({ environment, merchant_id: merchantId, client_key: clientKey, server_key: serverKey }),
            },
            token,
          )
        ).data,
      t("dashboard.paymentGateway.saved", "Pengaturan disimpan. Jalankan tes koneksi untuk mengaktifkan."),
    );

  const test = () =>
    call("test", async () => (await request<GatewayState>(`/sites/${siteId}/payment-gateway/test`, { method: "POST", headers }, token)).data, t("dashboard.paymentGateway.testOk", "Koneksi Midtrans berhasil"));

  const toggle = (enabled: boolean) =>
    call(
      "toggle",
      async () =>
        (await request<GatewayState>(`/sites/${siteId}/payment-gateway/enabled`, { method: "PATCH", headers, body: JSON.stringify({ enabled }) }, token)).data,
      enabled ? t("dashboard.paymentGateway.enabled", "Pembayaran online diaktifkan") : t("dashboard.paymentGateway.disabled", "Pembayaran online dinonaktifkan"),
    );

  const remove = async () => {
    if (!(await confirm({ title: t("dashboard.paymentGateway.disconnectConfirm", "Putuskan Midtrans dan hapus server key tersimpan?"), confirmLabel: t("dashboard.paymentGateway.disconnect", "Putuskan") }))) return;
    call("delete", async () => {
      await request(`/sites/${siteId}/payment-gateway`, { method: "DELETE", headers }, token);
      const res = await request<GatewayState>(`/sites/${siteId}/payment-gateway`, { headers }, token);
      return res.data;
    }, t("dashboard.paymentGateway.disconnected", "Midtrans diputuskan"));
  };

  const copyWebhook = async () => {
    if (!state?.webhook_url) return;
    try {
      await navigator.clipboard.writeText(state.webhook_url);
      pushToast(t("dashboard.paymentGateway.copied", "URL webhook disalin"), "success");
    } catch {
      pushToast(t("dashboard.paymentGateway.copyFailed", "Gagal menyalin, salin manual"), "error");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-primary" />
          {t("dashboard.paymentGateway.title", "Pembayaran Online (Midtrans)")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : !paid ? (
          <div className="flex items-start gap-2 rounded-lg border border-border/70 p-3 text-sm">
            <Lock className="w-4 h-4 mt-0.5 shrink-0" />
            <p>{t("dashboard.paymentGateway.locked", "Pembayaran online tersedia untuk paket berbayar. Upgrade paket untuk menghubungkan akun Midtrans Anda.")}</p>
          </div>
        ) : (
          <>
            {isSuperAdmin && !(!!plan && plan !== "free") && (
              <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs">
                {t("dashboard.paymentGateway.adminTestOnly", "Mode uji superadmin: paket situs ini free, jadi pembeli tetap tidak bisa membayar online. Untuk uji alur pembayaran penuh, beri tenant ini paket berbayar.")}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {t("dashboard.paymentGateway.desc", "Hubungkan akun Midtrans milik Anda. Pembeli membayar langsung ke akun Anda; Webjoz tidak menyimpan dana. Biaya transaksi mengikuti tarif Midtrans Anda.")}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="text-xs font-semibold space-y-1">
                <label className="block">{t("dashboard.paymentGateway.environment", "Environment")}</label>
                <CustomSelect
                  value={environment}
                  onChange={(val) => setEnvironment(val as "sandbox" | "production")}
                  options={[
                    { value: "sandbox", label: t("dashboard.paymentGateway.sandbox", "Sandbox (uji coba)") },
                    { value: "production", label: t("dashboard.paymentGateway.production", "Production") },
                  ]}
                />
              </div>
              <label className="text-xs font-semibold">
                {t("dashboard.paymentGateway.merchantId", "Merchant ID (opsional)")}
                <input value={merchantId} onChange={(e) => setMerchantId(e.target.value)} maxLength={64} className={`${INPUT} mt-1`} />
              </label>
              <label className="text-xs font-semibold">
                {t("dashboard.paymentGateway.clientKey", "Client key")}
                <input value={clientKey} onChange={(e) => setClientKey(e.target.value)} maxLength={128} placeholder={environment === "sandbox" ? "SB-Mid-client-…" : "Mid-client-…"} className={`${INPUT} mt-1`} />
              </label>
              <label className="text-xs font-semibold">
                {t("dashboard.paymentGateway.serverKey", "Server key")}
                <input
                  type="password"
                  autoComplete="off"
                  value={serverKey}
                  onChange={(e) => setServerKey(e.target.value)}
                  maxLength={256}
                  placeholder={state?.configured ? t("dashboard.paymentGateway.keepCurrent", "{hint} (kosongkan untuk tetap memakai)", { hint: state.server_key_hint }) : environment === "sandbox" ? "SB-Mid-server-…" : "Mid-server-…"}
                  className={`${INPUT} mt-1`}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={save} disabled={busy !== null} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50 cursor-pointer">
                {busy === "save" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} {t("dashboard.paymentGateway.save", "Simpan")}
              </button>
              {state?.configured && (
                <>
                  <button type="button" onClick={test} disabled={busy !== null} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer">
                    {busy === "test" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plug className="w-3.5 h-3.5" />} {t("dashboard.paymentGateway.test", "Tes koneksi")}
                  </button>
                  <button type="button" onClick={remove} disabled={busy !== null} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-50 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> {t("dashboard.paymentGateway.disconnect", "Putuskan")}
                  </button>
                </>
              )}
            </div>

            {state?.configured && (
              <div className="space-y-2 rounded-lg border border-border/70 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs">
                    {state.last_test_ok ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {t("dashboard.paymentGateway.verified", "Koneksi terverifikasi")}
                      </>
                    ) : (
                      <span className="opacity-70">{t("dashboard.paymentGateway.notVerified", "Belum terverifikasi. Jalankan tes koneksi.")}</span>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold">
                    <input type="checkbox" checked={state.enabled} disabled={busy !== null || (!state.enabled && !state.last_test_ok)} onChange={(e) => toggle(e.target.checked)} />
                    {t("dashboard.paymentGateway.enable", "Aktifkan pembayaran online")}
                  </label>
                </div>
                <div>
                  <div className="text-xs opacity-60 mb-1">
                    Tempel URL ini di Midtrans Dashboard → Settings → Configuration → Payment Notification URL
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 break-all rounded bg-muted px-2 py-1 text-xs">{state.webhook_url || "(APP_BASE_URL belum diatur di server)"}</code>
                    <button type="button" onClick={copyWebhook} className="rounded-lg border border-border p-1.5 cursor-pointer" aria-label="Salin URL">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
