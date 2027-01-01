"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useMemo, useRef, useState } from "react";
import AboutSection from "@/components/sections/about";
import SkillsSection from "@/components/sections/skills";
import WorksSection from "@/components/sections/works";
import { buildCssVars, loadGoogleFont } from "@/components/templates/helpers";
import type { DesignToken } from "@/components/templates/types";
import { MOCK_SHOWCASE_DATA } from "@/app/dashboard/admin/section-showcase/mock-data";
import { VariantEligibilityProvider, type VariantEligibilityContextValue } from "@/hooks/use-variant-eligibility";
import { request } from "@/lib/api/client";
import { useAuthToken } from "@/lib/auth-store";
import { getEnabledVariants } from "@/lib/design-assets-config";
import { useI18n } from "@/lib/i18n/context";
import { useActiveTenant } from "@/lib/tenant-store";
import { SectionVariantBridge } from "../components/SectionVariantBridge";

export type PortfolioSection = "works" | "about" | "skills";

const DEFAULTS: Record<PortfolioSection, string> = { works: "grid", about: "classic", skills: "chips" };

/** Varian About yang relevan untuk perorangan; sisanya tetap ada di Editor. */
const ABOUT_CHOICES = ["timeline", "milestone-showcase", "classic", "split-image"];

/** Lebar halaman yang ditiru; hasilnya diperkecil agar muat di kolom pratinjau. */
const PAGE_WIDTH = 1024;

/** Pilihan tampilan section portofolio beserta pratinjaunya. */
export function PortfolioLayoutCard({
  siteId,
  section,
  content,
  designToken,
  onChange,
  saving,
  disabled,
}: {
  siteId: number;
  section: PortfolioSection;
  content: any;
  designToken: any;
  onChange: (variant: string) => void;
  saving: boolean;
  disabled?: boolean;
}) {
  const { t, locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const token = useAuthToken();
  const { activeTenantId } = useActiveTenant();
  const [business, setBusiness] = useState<VariantEligibilityContextValue | null>(null);
  const locked = saving || disabled;

  const current: string = designToken?.layout?.section_variants?.[section] ?? DEFAULTS[section];
  const shownToken: any = {
    ...designToken,
    layout: {
      ...designToken?.layout,
      section_variants: { ...designToken?.layout?.section_variants, [section]: current },
    },
  };

  // Jenis bisnis situs menentukan badge rekomendasi, sama seperti di Editor.
  useEffect(() => {
    if (!token || !activeTenantId || !siteId) return;
    let active = true;
    request<{ business_archetype?: string; business_industry_id?: string }>(
      `/sites/${siteId}`,
      { headers: { "X-Tenant-ID": String(activeTenantId) } },
      token,
    )
      .then((res) => {
        if (active) {
          setBusiness({ archetype: res.data?.business_archetype, industryId: res.data?.business_industry_id });
        }
      })
      // Tanpa data bisnis, pilihan tetap tampil tanpa badge.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, activeTenantId, siteId]);

  return (
    <div className="mb-4 flex flex-col gap-4 rounded-xl border border-border/60 bg-card p-5 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold">{tr("Tampilan section", "Section layout")}</h2>
          <p className="text-xs text-muted-foreground">
            {section === "about"
              ? tr("Berlaku untuk Pengalaman dan Pendidikan.", "Applies to both Experience and Education.")
              : tr("Disimpan sebagai draf. Publish agar tampil di situs.", "Saved as a draft. Publish to show it.")}
          </p>
        </div>
        <Preview section={section} content={content} designToken={shownToken} />
      </div>
      <div
        className={`w-full shrink-0 sm:w-64 [&>div]:mb-0 ${locked ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={saving}
      >
        <VariantEligibilityProvider value={business}>
          <SectionVariantBridge
            key={section}
            sectionKey={section}
            designToken={shownToken}
            updateSectionVariant={(_section, value) => {
              if (!locked && value !== current) onChange(value);
            }}
            getEnabledVariants={(key, all) =>
              getEnabledVariants(key, all).filter(
                (v) => section !== "about" || v === current || ABOUT_CHOICES.includes(v),
              )
            }
            t={t}
            hintText={tr("Pilihan disimpan sebagai draf.", "Your choice is saved as a draft.")}
          />
        </VariantEligibilityProvider>
      </div>
    </div>
  );
}

/** Data seller bila sudah ada isinya, kalau belum data dummy. */
function previewData(section: PortfolioSection, content: any) {
  const own = content?.[section];
  const filled =
    !own?._is_example &&
    (section === "works"
      ? own?.items?.length
      : section === "skills"
        ? own?.groups?.length
        : own?.body || own?.milestones?.length);
  return { own: Boolean(filled), data: filled ? own : (MOCK_SHOWCASE_DATA as any)[section] };
}

function Preview({ section, content, designToken }: { section: PortfolioSection; content: any; designToken: DesignToken }) {
  const { locale } = useI18n();
  const tr = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const language = locale === "en" ? "en" : "id";
  const frameRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    const page = pageRef.current;
    if (!frame || !page) return;
    const observer = new ResizeObserver(() => {
      const next = frame.clientWidth / PAGE_WIDTH;
      setScale(next);
      setHeight(page.offsetHeight * next);
    });
    observer.observe(frame);
    observer.observe(page);
    return () => observer.disconnect();
  }, []);

  const heading = designToken.typography?.heading_font;
  const body = designToken.typography?.body_font;
  useEffect(() => {
    loadGoogleFont(heading, body);
  }, [heading, body]);

  const cssVars = useMemo(() => buildCssVars(designToken), [designToken]);
  const { own, data } = previewData(section, content);

  return (
    <figure className="space-y-1.5">
      {/* Bisa digulir, tapi isinya tidak bisa diklik. */}
      <div
        ref={frameRef}
        tabIndex={0}
        aria-label={tr("Pratinjau tampilan", "Layout preview")}
        className="h-72 overflow-y-auto overflow-x-hidden rounded-xl border border-border/80"
      >
        <div style={{ height }} className="overflow-hidden">
          <div
            ref={pageRef}
            inert
            data-site-theme={designToken.theme_mode ?? "light"}
            style={{
              ...(cssVars as React.CSSProperties),
              width: PAGE_WIDTH,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              background: "var(--dt-bg, #ffffff)",
              color: "var(--dt-text, #1e293b)",
              fontFamily: "var(--dt-body-font, sans-serif)",
            }}
          >
            {section === "works" ? (
              <WorksSection works={data} design_token={designToken} language={language} />
            ) : section === "skills" ? (
              <SkillsSection skills={data} design_token={designToken} language={language} />
            ) : (
              <AboutSection about={data} design_token={designToken} language={language} />
            )}
          </div>
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        {own
          ? tr("Pratinjau dengan data Anda.", "Preview with your data.")
          : tr("Contoh dengan data dummy, karena belum ada isi.", "Sample data, because this is still empty.")}
      </figcaption>
    </figure>
  );
}
