"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { Loader2, Rocket } from "lucide-react";
import { Button, Dialog } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { sampleKeys } from "@/lib/sample-content";
import { useToast } from "@/components/toast-provider";
import type { ModerationViolation } from "@/components/moderation-block";
import PublishModal from "../modals/PublishModal";

/** Publish dari halaman Portofolio, dengan alur yang sama seperti di Editor. */
export function PortfolioPublishButton({
  siteId,
  content,
  saveNow,
  disabled,
}: {
  siteId: number;
  content: any;
  /** Simpan draf sekarang; false bila masih ada isian yang belum tersimpan. */
  saveNow: () => Promise<boolean>;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();

  const [site, setSite] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [violations, setViolations] = useState<ModerationViolation[] | null>(null);
  const [appealing, setAppealing] = useState(false);
  const [appealed, setAppealed] = useState(false);

  useEffect(() => {
    if (!token || !activeTenantId || !siteId) return;
    let active = true;
    request<any>(`/sites/${siteId}`, { headers: { "X-Tenant-ID": String(activeTenantId) } }, token)
      .then((res) => {
        if (active) setSite(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, activeTenantId, siteId]);

  if (!site) return null;
  const headers = { "X-Tenant-ID": String(activeTenantId) };

  const open = () => {
    setViolations(null);
    setAppealed(false);
    if (site.status === "published") setConfirmOpen(true);
    else setModalOpen(true);
  };

  const publish = async (subdomain: string, contentVerified?: boolean) => {
    if (!token || !activeTenantId) return;
    try {
      setPublishing(true);
      // Yang terbit adalah draf di server, jadi isian terakhir disimpan dulu.
      if (!(await saveNow())) {
        pushToast(t("dashboard.sitesEditor.saveFailed"), "error");
        return;
      }
      await request(`/sites/${site.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ name: site.name, template_id: site.template_id, subdomain }),
      }, token);
      const res = await request<any>(`/sites/${site.id}/publish`, {
        method: "POST",
        headers,
        body: JSON.stringify({ content_verified: contentVerified === true }),
      }, token);
      if (res.data) setSite(res.data);
      setModalOpen(false);
      pushToast(t("dashboard.sitesEditor.publishSuccess"), "success");
    } catch (err) {
      const apiErr = err as { code?: string; message?: string; details?: unknown };
      if (apiErr.code === "MODERATION_VIOLATIONS" && Array.isArray(apiErr.details)) {
        setViolations(apiErr.details as ModerationViolation[]);
        setModalOpen(true);
      } else if (apiErr.code === "ERR_CONTENT_NOT_VERIFIED") {
        setModalOpen(true);
      } else if (apiErr.code === "ERR_SUBDOMAIN_TAKEN") {
        pushToast(t("dashboard.sites.toastSubdomainTaken"), "error");
      } else if (apiErr.code === "ERR_SUBDOMAIN_RESERVED") {
        pushToast(t("dashboard.sites.subdomainReservedHint"), "error");
      } else {
        pushToast(apiErr.message || t("dashboard.sitesEditor.publishFailed"), "error");
      }
    } finally {
      setPublishing(false);
    }
  };

  const appeal = async (message: string) => {
    if (!token) return;
    setAppealing(true);
    try {
      await request(`/sites/${site.id}/appeal`, { method: "POST", headers, body: JSON.stringify({ message }) }, token);
      setAppealed(true);
    } catch (err) {
      pushToast((err as Error).message || t("dashboard.sitesEditor.moderationAppealFailed"), "error");
    } finally {
      setAppealing(false);
    }
  };

  return (
    <>
      <Button onClick={open} disabled={disabled || publishing} className="gap-2 shadow-sm">
        {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
        {site.status === "published" ? t("dashboard.sitesEditor.apply") : t("dashboard.sitesEditor.publishShort")}
      </Button>

      {modalOpen && (
        <PublishModal
          site={site}
          siteId={String(site.id)}
          sampleSections={sampleKeys(content)}
          onConfirm={publish}
          onCancel={() => {
            setModalOpen(false);
            setViolations(null);
            setAppealed(false);
          }}
          loading={publishing}
          violations={violations ?? undefined}
          onAppealSubmit={appeal}
          appealLoading={appealing}
          appealDone={appealed}
        />
      )}

      {confirmOpen && (
        <Dialog open onOpenChange={(next) => !next && setConfirmOpen(false)} title={t("dashboard.sitesEditor.confirmPublishTitle")}>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t("dashboard.sitesEditor.confirmPublishBody", undefined, { subdomain: site.subdomain })}.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmOpen(false)}>
                {t("dashboard.sitesEditor.cancel")}
              </Button>
              <Button
                className="flex-1"
                disabled={publishing}
                onClick={() => {
                  setConfirmOpen(false);
                  void publish(site.subdomain);
                }}
              >
                {t("dashboard.sitesEditor.confirmApply")}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
