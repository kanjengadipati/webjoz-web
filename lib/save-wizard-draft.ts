import { request } from "@/lib/api/client";
import { buildFullContent } from "@/lib/build-full-content";
import { materializeContentMedia } from "@/lib/materialize-content-media";
import { materializeDraftMedia, stripPendingMedia } from "@/lib/draft-media-store";
import { uploadImageFile } from "@/components/file-upload";
import { materializePendingCvInContent } from "@/lib/pending-cv-store";

export interface WizardDraft {
  businessName: string;
  businessType?: string;
  businessSubType?: string;
  description?: string;
  whatsapp?: string;
  language?: string;
  templateId?: string;
  previewContent?: Record<string, any>;
  previewDesignToken?: Record<string, any>;
  /** Peta blob-URL → URL asli yang disimpan di IndexedDB sebelum redirect login. */
  previewMediaOriginals?: Record<string, string>;
  logo_url?: string | null;
  purpose?: string;
  businessArchetype?: string;
}

function slugPart(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9-]/g, "");
}

/**
 * Membuat site dari draft wizard (tanpa AI ulang) di tenant tertentu.
 * Dipakai bersama oleh auto-save setelah login dan oleh halaman sukses upgrade.
 * Sengaja TIDAK membuat tenant baru: kalau kena ERR_SITE_LIMIT, error dilempar
 * ke pemanggil agar user diarahkan ke upgrade, bukan melewati batas paket.
 */
export async function saveDraftAsSite(args: {
  draft: WizardDraft;
  tenantId: number | string;
  token: string;
  onImageFailures?: (count: number) => void;
}): Promise<string> {
  const { draft, tenantId, token, onImageFailures } = args;
  const headers = { "X-Tenant-ID": String(tenantId) };

  const createRes = await request<any>(
    "/sites",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: draft.businessName,
        template_id: draft.templateId || "TEMPLATE_DYNAMIC",
        subdomain: `${slugPart(draft.businessName)}-${Math.floor(Math.random() * 9000 + 1000)}`,
        language: draft.language || "id",
        purpose: draft.purpose,
        business_archetype: draft.businessArchetype,
      }),
    },
    token
  );
  const siteId: string = createRes.data.id;

  if (draft.previewContent) {
    let logo: string | null | undefined =
      draft.logo_url || draft.previewContent?.header?.logo_url || draft.previewContent?.seo?.favicon_url;

    if (logo?.startsWith("data:")) {
      try {
        const blob = await (await fetch(logo)).blob();
        const ext =
          blob.type === "image/svg+xml" ? "svg" : blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
        logo = await uploadImageFile(new File([blob], `brand-logo.${ext}`, { type: blob.type || "image/png" }), {
          maxWidth: 512,
          maxHeight: 512,
        });
      } catch (e) {
        console.warn("[saveDraftAsSite] logo upload failed, omitting base64", e);
        logo = null;
      }
    }

    const draftMat = await materializeDraftMedia(draft.previewContent, draft.previewMediaOriginals ?? {});
    const matResult = await materializeContentMedia(draftMat.content, draft.previewContent);
    const failed = matResult.failed + draftMat.failed;
    if (failed > 0) onImageFailures?.(failed);
    const content = await materializePendingCvInContent(stripPendingMedia(matResult.content));

    const enriched = buildFullContent(
      { content, design_token: draft.previewDesignToken, logo_url: logo },
      draft.businessName,
      draft.businessSubType || draft.businessType || "",
      draft.description || "",
      draft.whatsapp || ""
    );
    if (logo && !logo.startsWith("data:")) {
      if (enriched.header) enriched.header.logo_url = logo;
      if (enriched.seo) enriched.seo.favicon_url = logo;
    }
    await request(
      `/sites/${siteId}/content`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ content: enriched, design_token: draft.previewDesignToken || {} }),
      },
      token
    );
  }
  return siteId;
}
