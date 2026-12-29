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
}

/** Hasil menyimpan draf sebelum publish. */
export type PublishDraft = { error: string } | { baseVersion?: number };

export type PublishResult =
  | { status: "published"; site?: any }
  /** Butuh PublishModal: deklarasi konten belum ada, atau ada pelanggaran moderasi. */
  | { status: "needs-modal" }
  /** Draf berubah di tempat lain sejak disimpan dari halaman ini. */
  | { status: "conflict" }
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
    /** Menyimpan draf, lalu mengembalikan versinya agar server menolak draf lain. */
    saveDraft?: () => Promise<PublishDraft>,
  ): Promise<PublishResult> => {
    if (!token || !activeTenantId) return { status: "failed" };
    const headers = { "X-Tenant-ID": String(activeTenantId) };
    setPublishing(true);
    try {
      // Yang terbit adalah draf di server.
      const draft = await saveDraft?.();
      if (draft && "error" in draft) {
        pushToast(draft.error, "error");
        return { status: "failed" };
      }
      const res = await request<any>(`/sites/${site.id}/publish`, {
        method: "POST",
        headers,
        // Subdomain ikut di sini agar hanya berubah bila publish berhasil.
        body: JSON.stringify({
          content_verified: contentVerified === true,
          subdomain,
          base_version: draft && "baseVersion" in draft ? draft.baseVersion : undefined,
        }),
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
      if (apiErr.code === "ERR_CONTENT_CONFLICT") {
        pushToast(apiErr.message || t("dashboard.sitesEditor.publishFailed"), "error");
        return { status: "conflict" };
      }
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
