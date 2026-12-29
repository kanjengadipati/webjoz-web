import { request } from "@/lib/api/client";
import { buildFullContent } from "@/lib/build-full-content";
import { materializeContentMedia, sanitizeContentMedia } from "@/lib/materialize-content-media";
import { persistDraftMedia } from "@/lib/draft-media-store";
import { releaseAllMediaBlobs } from "@/lib/media-originals";
import { trackAdEvent } from "@/lib/ad-tracking";
import { uploadImageFile } from "@/components/file-upload";
import { dataUrlToBlob } from "@/lib/wizard-font-storage";
import { encodeSiteId } from "@/lib/sqids";
import { PENDING_KEY } from "./constants";
import { selectTemplate, generateSubdomain, generateSlug } from "./helpers";
import { clearWizardSnapshot, savePendingUpgradeDraft } from "./wizard-persistence";
import { clearCustomFontStorage } from "@/lib/wizard-font-storage";
import { persistCustomFonts } from "./wizard-theme-utils";

import type React from "react";

type AnyObj = Record<string, any>;

export async function goToEditorOrSave(args: {
  token?: string | null;
  mode: "public" | "dashboard";
  activeTenantId: number | string | null;
  createTenant?: (name: string, slug: string) => Promise<any>;
  resolveBusinessTenant?: (businessName: string) => Promise<number | string | null>;
  onNeedAuth?: () => void;
  router: { push: (href: string) => void };
  t: (key: string, fallback: string, vars?: Record<string, string>) => string;
  pushToast: (msg: string, type?: "error" | "info" | "success") => void;
  chat: AnyObj;
  preview: AnyObj;
  themeDraft: AnyObj;
  renderedToken: AnyObj | null | undefined;
  isSavingRef: React.MutableRefObject<boolean>;
  savedAndNavigatingRef: React.MutableRefObject<boolean>;
  setShowUpgradeModal: (v: boolean) => void;
}) {
  const {
    token, mode, activeTenantId, createTenant, resolveBusinessTenant, onNeedAuth,
    router, t, pushToast, chat, preview, themeDraft, renderedToken,
    isSavingRef, savedAndNavigatingRef, setShowUpgradeModal,
  } = args;

  if (isSavingRef.current) return;
  isSavingRef.current = true;
  trackAdEvent("save_clicked", {
    business_type: chat.businessTypeRef.current || chat.businessType,
    business_sub_type: chat.businessSubTypeRef.current || chat.businessSubType,
    mood: chat.moodRef.current || chat.mood,
  });

  if (!token) {
    isSavingRef.current = false;
    let contentToSave = preview.previewData?.content || preview.streamedSections;
    try {
      contentToSave = (await persistDraftMedia(contentToSave)).content;
    } catch {
      contentToSave = sanitizeContentMedia(contentToSave);
    }
    const tokenToSave = renderedToken || preview.streamedDesignToken;
    const templateIdToSave = preview.previewData?.template_id || preview.streamedTemplateId || (preview.streamedDesignToken as any)?.template_id || selectTemplate(chat.businessSubType || chat.businessType);

    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify({
        businessName: chat.businessName,
        businessType: chat.businessType,
        businessSubType: chat.businessSubType,
        description: chat.description,
        whatsapp: chat.whatsapp || "",
        service_area: chat.serviceArea || "",
        mood: chat.mood || "",
        language: chat.siteLanguageRef.current ?? chat.siteLanguage ?? "id",
        templateId: templateIdToSave,
        previewContent: contentToSave,
        previewDesignToken: tokenToSave,
        logo_url: chat.brandLogoUrl || undefined,
        brandPalette: chat.brandLogoPalette || undefined,
        brandLogoThemeMode: chat.brandLogoThemeMode || undefined,
        purpose: chat.sitePurposeRef.current || undefined,
        businessArchetype: chat.archetypeRef.current || undefined,
        savedAt: Date.now(),
      }));
      localStorage.setItem("webjoz_login_redirect", "/create?action=save");
    } catch { /* storage quota */ }

    if (onNeedAuth) onNeedAuth();
    else router.push(`/login?redirect=${encodeURIComponent("/create?action=save")}`);
    return;
  }

  try {
    let tenantId: number | string | null = activeTenantId;
    if (!tenantId && mode === "public" && resolveBusinessTenant) {
      tenantId = await resolveBusinessTenant(chat.businessName);
    } else if (!tenantId && mode === "public" && createTenant) {
      const slug = generateSlug(chat.businessName);
      const created = await createTenant(chat.businessName, slug);
      if (created?.id) tenantId = created.id;
      else throw new Error("Gagal membuat workspace.");
    }
    if (!tenantId) throw new Error("Workspace tidak ditemukan.");

    const subdomain = generateSubdomain(chat.businessName);
    const createRes = await request<any>(
      "/sites",
      {
        method: "POST",
        headers: { "X-Tenant-ID": tenantId.toString() },
        body: JSON.stringify({
          name: chat.businessName,
          template_id: preview.previewData?.template_id || selectTemplate(chat.businessSubType || chat.businessType),
          subdomain,
          language: chat.siteLanguageRef.current ?? chat.siteLanguage ?? "id",
          business_archetype: chat.archetypeRef.current || chat.archetype || undefined,
          business_industry_id: chat.industryIdRef.current || chat.industryId || undefined,
          business_industry_custom: chat.industryCustom || undefined,
          purpose: chat.sitePurposeRef.current || undefined,
        }),
      },
      token
    );
    if (createRes.status !== "success") throw new Error(createRes.message);
    const siteId = createRes.data.id;

    if (preview.previewData) {
      let logoForSave = chat.brandLogoUrl;
      if (logoForSave?.startsWith("data:")) {
        try {
          const blob = dataUrlToBlob(logoForSave);
          const ext = blob.type === "image/svg+xml" ? "svg" : blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
          logoForSave = await uploadImageFile(new File([blob], `brand-logo.${ext}`, { type: blob.type || "image/png" }), { maxWidth: 512, maxHeight: 512 });
        } catch (uploadErr) {
          console.error("[wizard] failed to upload logo to storage before save", uploadErr);
          logoForSave = null;
          pushToast(t("dashboard.wizard.theme.logoUploadFailed", "Logo gagal diunggah ke penyimpanan dan dilewati."), "info");
        }
      }

      const baseTypo = preview.previewHistory[preview.historyIndex]?.design_token?.typography;
      const typography = await persistCustomFonts(renderedToken?.typography, baseTypo, (slot) =>
        pushToast(
          t("dashboard.wizard.theme.fontUploadFailed", "Font {slot} gagal diunggah dan dikembalikan ke font bawaan.", {
            slot: slot === "heading" ? t("dashboard.wizard.theme.slotHeading", "judul") : t("dashboard.wizard.theme.slotBody", "isi"),
          }),
          "info"
        )
      );
      const finalDesignToken = typography ? { ...renderedToken, typography } : renderedToken;

      const matResult = await materializeContentMedia(preview.previewData.content, preview.streamedSections);
      if (matResult.failed > 0) {
        console.warn("[wizard] Beberapa gambar gagal di-upload, fallback ke gambar AI:", matResult.failed, matResult.failedPaths ?? []);
        pushToast(
          t("dashboard.wizard.imageUploadFailed", "{n} foto gagal diunggah dan diganti foto bawaan. Kamu bisa menggantinya lagi di editor.", { n: String(matResult.failed) }) +
            (matResult.failedPaths?.length ? ` — ${matResult.failedPaths.join(", ")}` : ""),
          "info"
        );
      }
      const contentForSave = matResult.content;

      const enrichedContent = buildFullContent(
        { content: contentForSave, design_token: finalDesignToken, logo_url: logoForSave },
        chat.businessName, chat.businessSubType || chat.businessType, chat.description, chat.whatsapp
      );
      if (logoForSave && !logoForSave.startsWith("data:")) {
        if (enrichedContent.header) enrichedContent.header.logo_url = logoForSave;
        if (enrichedContent.seo) enrichedContent.seo.favicon_url = logoForSave;
      }
      await request(
        `/sites/${siteId}/content`,
        { method: "PUT", headers: { "X-Tenant-ID": tenantId.toString() }, body: JSON.stringify({ content: enrichedContent, design_token: finalDesignToken }) },
        token
      );
    }

    localStorage.removeItem(PENDING_KEY);
    savedAndNavigatingRef.current = true;
    clearWizardSnapshot();
    clearCustomFontStorage();
    preview.clearEditHistory();
    preview.setHasUnsavedEdits(false);
    releaseAllMediaBlobs();
    trackAdEvent("site_saved", {
      business_type: chat.businessTypeRef.current || chat.businessType,
      business_sub_type: chat.businessSubTypeRef.current || chat.businessSubType,
      mood: chat.moodRef.current || chat.mood,
    });
    router.push(`/dashboard/sites/${encodeSiteId(siteId)}`);
  } catch (err: any) {
    if (err.statusCode === 403 && err.code === "ERR_SITE_LIMIT") {
      savePendingUpgradeDraft({
        businessName: chat.businessName,
        businessType: chat.businessType,
        businessSubType: chat.businessSubType,
        description: chat.description,
        whatsapp: chat.whatsapp,
        serviceArea: chat.serviceArea,
        mood: chat.mood,
        templateId: preview.previewData?.template_id || "TEMPLATE_DYNAMIC",
        previewContent: preview.previewData?.content,
        previewDesignToken: renderedToken ?? undefined,
        purpose: chat.sitePurposeRef.current || undefined,
        businessArchetype: chat.archetypeRef.current || undefined,
        savedAt: Date.now(),
      });
      isSavingRef.current = false;
      setShowUpgradeModal(true);
      return;
    }
    isSavingRef.current = false;
    pushToast(err.message || "Terjadi kesalahan. Silakan coba lagi.", "error");
  }
}
