"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useState } from "react";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { useToast } from "@/components/toast-provider";
import type { ModerationViolation } from "@/components/moderation-block";

export interface PublishableSite {
  id: number | string;
  name: string;
  template_id?: string;
}

export type PublishResult =
  | { status: "published"; site?: any }
  /** Butuh PublishModal: deklarasi konten belum ada, atau ada pelanggaran moderasi. */
  | { status: "needs-modal" }
  | { status: "failed" };

/** Satu-satunya alur publish: dipakai Editor, daftar situs, dan halaman Portofolio. */
export function usePublishSite() {
  const { t } = useI18n();
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();

  const [publishing, setPublishing] = useState(false);
  const [violations, setViolations] = useState<ModerationViolation[] | null>(null);
  const [appealSubmitting, setAppealSubmitting] = useState(false);
  const [appealed, setAppealed] = useState(false);

  const resetModeration = useCallback(() => {
    setViolations(null);
    setAppealed(false);
  }, []);

  const publish = async (
    site: PublishableSite,
    subdomain: string,
    contentVerified?: boolean,
    /** Menyimpan draf sebelum publish. Mengembalikan pesan bila gagal. */
    beforePublish?: () => Promise<string | null>,
  ): Promise<PublishResult> => {
    if (!token || !activeTenantId) return { status: "failed" };
    const headers = { "X-Tenant-ID": String(activeTenantId) };
    setPublishing(true);
    try {
      // Yang terbit adalah draf di server.
      const saveError = await beforePublish?.();
      if (saveError) {
        pushToast(saveError, "error");
        return { status: "failed" };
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
      resetModeration();
      return { status: "published", site: res.data };
    } catch (err) {
      const apiErr = err as { code?: string; message?: string; details?: unknown };
      if (apiErr.code === "MODERATION_VIOLATIONS" && Array.isArray(apiErr.details)) {
        setViolations(apiErr.details as ModerationViolation[]);
        setAppealed(false);
        return { status: "needs-modal" };
      }
      // Belum ada deklarasi tercatat (mis. situs terbit sebelum aturan ini ada).
      if (apiErr.code === "ERR_CONTENT_NOT_VERIFIED") return { status: "needs-modal" };
      if (apiErr.code === "ERR_SUBDOMAIN_TAKEN") {
        pushToast(t("dashboard.sites.toastSubdomainTaken"), "error");
      } else if (apiErr.code === "ERR_SUBDOMAIN_RESERVED") {
        pushToast(t("dashboard.sites.subdomainReservedHint"), "error");
      } else {
        pushToast(apiErr.message || t("dashboard.sitesEditor.publishFailed"), "error");
      }
      return { status: "failed" };
    } finally {
      setPublishing(false);
    }
  };

  const appeal = async (siteId: number | string, message: string) => {
    if (!token || !activeTenantId) return;
    setAppealSubmitting(true);
    try {
      await request(`/sites/${siteId}/appeal`, {
        method: "POST",
        headers: { "X-Tenant-ID": String(activeTenantId) },
        body: JSON.stringify({ message }),
      }, token);
      setAppealed(true);
    } catch (err) {
      pushToast((err as Error).message || t("dashboard.sitesEditor.moderationAppealFailed"), "error");
    } finally {
      setAppealSubmitting(false);
    }
  };

  return { publishing, violations, appealSubmitting, appealed, publish, appeal, resetModeration };
}
