"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Rocket } from "lucide-react";
import { Button, Dialog } from "webjoz-ui";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { useI18n } from "@/lib/i18n/context";
import { sampleKeys } from "@/lib/sample-content";
import { useToast } from "@/components/toast-provider";
import { usePublishSite } from "@/hooks/use-publish-site";
import { UnpublishedBadge } from "@/components/unpublished-badge";
import PublishModal from "../modals/PublishModal";

/** Publish dari halaman Portofolio, dengan alur yang sama seperti di Editor. */
export function PortfolioPublishButton({
  siteId,
  content,
  saveNow,
  onConflict,
  unpublished,
  onPublished,
  disabled,
}: {
  siteId: number;
  content: any;
  /** Simpan draf sekarang; versinya, atau null bila ada isian yang belum tersimpan. */
  saveNow: () => Promise<number | null>;
  /** Draf sudah berubah di tempat lain. */
  onConflict: () => void;
  /** Draf berbeda dari versi terbit. */
  unpublished: boolean;
  onPublished: () => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const { pushToast } = useToast();

  const [site, setSite] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { publishing, violations, appealSubmitting, appealed, publish, appeal, resetModeration } = usePublishSite();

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
  const open = () => {
    resetModeration();
    if (site.status === "published") setConfirmOpen(true);
    else setModalOpen(true);
  };

  const runPublish = async (subdomain: string, contentVerified?: boolean) => {
    const result = await publish(site, subdomain, contentVerified, async () => {
      const baseVersion = await saveNow();
      return baseVersion === null
        ? { error: t("dashboard.sitesEditor.saveFailed") }
        : { baseVersion: baseVersion || undefined };
    });
    if (result.status === "conflict") {
      setModalOpen(false);
      onConflict();
    }
    if (result.status === "needs-modal") setModalOpen(true);
    if (result.status !== "published") return;
    if (result.site) setSite(result.site);
    onPublished();
    setModalOpen(false);
    pushToast(t("dashboard.sitesEditor.publishSuccess"), "success");
  };

  return (
    <>
      {site.status === "published" && unpublished && <UnpublishedBadge className="order-first mr-auto basis-[calc(100%-2.5rem)] sm:order-none sm:mr-0 sm:basis-auto" />}
      <Button onClick={open} disabled={disabled || publishing} className="gap-2 shadow-sm">
        {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
        {site.status === "published" ? t("dashboard.sitesEditor.apply") : t("dashboard.sitesEditor.publishShort")}
      </Button>

      {/* Portal: tombol ini bisa berada di dalam bar sticky, yang akan mengurung dialog. */}
      {(modalOpen || confirmOpen) && createPortal(
        <>
          {modalOpen && (
            <PublishModal
              site={site}
              siteId={String(site.id)}
              sampleSections={sampleKeys(content)}
              onConfirm={runPublish}
              onCancel={() => {
                setModalOpen(false);
                resetModeration();
              }}
              loading={publishing}
              violations={violations ?? undefined}
              onAppealSubmit={(message) => void appeal(site.id, message)}
              appealLoading={appealSubmitting}
              appealDone={appealed}
            />
          )}

          {confirmOpen && (
            <Dialog open onOpenChange={(next) => !next && setConfirmOpen(false)} title={t("dashboard.sitesEditor.confirmPublishTitle")}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t("dashboard.sitesEditor.confirmPublishBody", undefined, { subdomain: site.subdomain })}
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
                      void runPublish(site.subdomain);
                    }}
                  >
                    {t("dashboard.sitesEditor.confirmApply")}
                  </Button>
                </div>
              </div>
            </Dialog>
          )}
        </>,
        document.body,
      )}
    </>
  );
}
