"use client";

import React from "react";
import { MemoPreviewSectionWrapper, MemoSectionContent } from "./editor";
import {
  WAFloatingButton, BackToTop, CartFab,
  CartProvider, FeatureMarkerProvider, getFeatureMarker,
} from "./shared";
import { BlogPostsSection } from "./blog-section";

import { buildCssVars, resolveSiteTheme, loadGoogleFont, filterEmptySections, getSectionVariant, withoutHidden, retargetWorksLinks } from "./helpers";
import type { TemplateProps, DesignToken, ContentSection } from "./types";
import { SiteLoadingScreen, resolvePreloaderConfig } from "webjoz-ui";

// Section components (Phase 1 extraction)
import HeroSection from "../sections/hero";
import AboutSectionInner from "../sections/about";
import BenefitsSectionInner from "../sections/benefits";
import FaqSectionInner from "../sections/faq";
import CtaSectionInner from "../sections/cta";
import ContactSectionInner from "../sections/contact";
import MenuSectionInner from "../sections/menu";
import CatalogSectionInner from "../sections/catalog";
import TestimonialsSectionInner from "../sections/testimonials";
import GallerySection from "../sections/gallery";
import WorksSection from "../sections/works";
import StatsSectionInner from "../sections/stats";
import SkillsSectionInner from "../sections/skills";
import PartnersSectionInner from "../sections/partners";
import PricingSectionInner from "../sections/pricing";
import { cvEditTarget, withSharedCv } from "@/lib/portfolio-cv";
import HeaderSection from "../sections/header";
import FooterSection from "../sections/footer";
import { contactLinkSuggestions } from "@/lib/preview-examples";
import { useTaxonomyV2 } from "@/hooks/use-taxonomy";

// Phase 3: Dual-schema support — normalize flat content to sections[] format
// Phase 4: Layout engine defaults
const ENGINE_ORDER: Record<string, string[]> = {
  default: ["hero", "about", "benefits", "stats", "gallery", "partners", "pricing", "cta", "faq", "contact"],
  storytelling: ["hero", "about", "stats", "testimonials", "gallery", "partners", "faq", "cta", "contact"],
  showcase: ["hero", "benefits", "stats", "catalog", "menu", "gallery", "partners", "pricing", "testimonials", "cta", "contact"],
  minimal: ["hero", "contact"],
};

function normalizeContent(content: TemplateProps["content"], dt: DesignToken | null): ContentSection[] {
  if (content.sections && content.sections.length > 0) {
    return content.sections;
  }

  const engine = dt?.layout?.engine || "default";
  const baseOrder: string[] = dt?.layout?.section_order ?? ENGINE_ORDER[engine] ?? ENGINE_ORDER.default;
  const extras = (["menu", "catalog", "stats", "partners", "pricing", "testimonials", "gallery", "works", "blog"] as const).filter(
    (key) => content[key] && !baseOrder.includes(key)
  );
  const order = (() => {
    if (extras.length === 0) return baseOrder;
    const o = [...baseOrder];
    const insertBefore = o.indexOf("cta") >= 0 ? o.indexOf("cta") : o.indexOf("faq") >= 0 ? o.indexOf("faq") : -1;
    if (insertBefore >= 0) { o.splice(insertBefore, 0, ...extras); } else { o.push(...extras); }
    return o;
  })();

  return order
    .filter((key) => content[key as keyof typeof content])
    .map((key) => ({ type: key, data: content[key as keyof typeof content] as Record<string, any> }));
}

// ─── TemplateDynamic ────────────────────────────────────────────────────────

/** Key section yang benar-benar tampil di halaman; dipakai footer agar tidak menautkan section yang tidak ada atau tersembunyi. */
function footerPresentSections(content: object, visibleOrder?: string[]): string[] {
  const allowed = visibleOrder ? new Set(visibleOrder) : null;
  return Object.entries(content)
    .filter(([k, v]) => {
      if (!v || typeof v !== "object" || (v as { _is_example?: boolean })._is_example) return false;
      if (allowed && !allowed.has(k)) return false;
      return true;
    })
    .map(([k]) => k);
}

export const TemplateDynamic: React.FC<TemplateProps> = ({
  content: savedContent, design_token,
  onSubmitLead, leadSubmitting = false, leadSuccess = false, leadError = null,
  activeSection, onSelectSection, onRegenSection, onUpdateField: saveField, onUpdateSectionVariant, collapseSheetForInlineEdit, onEditingStateChange,
  isEditorMode = false, editorChrome, arrivedSections, isPremium = false, language, tenantDomain, viewMode
}) => {
  const dt = design_token ?? null;
  const industryId = (dt?.layout as { industry_id?: string } | undefined)?.industry_id;
  const { getIndustry } = useTaxonomyV2(language === "en" ? "en" : "id");
  const industryPreview = industryId ? getIndustry(industryId)?.preview : undefined;
  const previewContactLinks = industryPreview?.contact_links;
  // CV portofolio: header, about, dan kontak merender nilai yang sama.
  const content = React.useMemo(() => withSharedCv(savedContent, dt, language), [savedContent, dt, language]);
  const onUpdateField = React.useMemo(
    () =>
      saveField &&
      ((section: string, key: string, val: any) => saveField(cvEditTarget(section, key, savedContent, dt), key, val)),
    [saveField, savedContent, dt],
  );
  const { header, footer, seo } = content;
  // Memoize CSS vars — buildCssVars is pure but iterates ~30 keys on every call.
  // The editor re-renders frequently (inline edits, hover, scroll) so this
  // avoids redundant work when only non-design props change.
  const cssVars = React.useMemo(() => buildCssVars(dt), [
    dt?.theme_mode,
    dt?.palette?.primary,
    dt?.palette?.accent,
    dt?.palette?.background,
    dt?.palette?.surface,
    dt?.palette?.text,
    dt?.dark_palette?.background,
    dt?.dark_palette?.text,
    dt?.dark_palette?.primary,
    dt?.dark_palette?.accent,
    dt?.dark_palette?.surface,
    dt?.typography?.heading_font,
    dt?.typography?.body_font,
    dt?.typography?.heading_weight,
    dt?.typography?.heading_size_hero,
    dt?.typography?.heading_style,
    dt?.typography?.heading_transform,
    dt?.typography?.heading_tracking,
    dt?.layout?.section_spacing,
    dt?.layout?.corner_radius,
  ]);

  const rawSections = normalizeContent(content, dt);
  const resolvedSections = React.useMemo(() => {
    const order = rawSections.map((s) => s.type);
    const editing = editorChrome ?? isEditorMode;
    const filteredOrder = filterEmptySections(order, content, editing);
    const visible = rawSections.filter((s) => filteredOrder.includes(s.type));
    if (editing || filteredOrder.includes("works")) return visible;
    return visible.map((s) =>
      s.type === "hero" || s.type === "cta" ? { ...s, data: retargetWorksLinks(s.data, language) } : s,
    );
  }, [rawSections, content, isEditorMode, editorChrome, language]);
  const sectionOrder = resolvedSections.map((s) => s.type);

  React.useEffect(() => {
    loadGoogleFont(dt?.typography?.heading_font, dt?.typography?.body_font);
  }, [dt?.typography?.heading_font, dt?.typography?.body_font]);

  const rootStyle: any = {
    ...cssVars,
    fontFamily: "var(--dt-body-font)",
    background: "var(--dt-bg)",
    color: "var(--dt-text)",
    minHeight: "100vh",
    overflowX: "clip",
    containerType: "inline-size",
  };

  const getVariantFor = (secKey: string) => getSectionVariant(dt, secKey);

  const renderSectionFromContent = (sec: ContentSection) => {
    const key = sec.type;
    const labelMap: Record<string, string> = {
      hero: "Hero", about: "Tentang", benefits: "Keunggulan",
      faq: "FAQ", cta: "CTA", contact: "Kontak",
      testimonials: "Testimoni", menu: "Menu", catalog: "Katalog",
      gallery: "Galeri", stats: "Statistik", skills: "Keahlian", partners: "Mitra / Klien",
      pricing: "Paket & Harga", blog: "Blog", works: "Portofolio",
    };
    const label = labelMap[key] || key;
    const secVariant = getVariantFor(key);

    switch (key) {
      case "hero": {
        const h = sec.data as TemplateProps["content"]["hero"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={isEditorMode} hasHeaderOverlay={getVariantFor("header") === "transparent-overlay"}>
            <MemoSectionContent content={{ hero: h, dt }} render={(data) => {
              const { hero: hh, dt: dd } = data;
              return (
                <HeroSection
                  hero={hh}
                  contact={content.contact}
                  onSubmitLead={onSubmitLead}
                  leadSubmitting={leadSubmitting}
                  leadSuccess={leadSuccess}
                  leadError={leadError}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "hero"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "about": {
        const a = sec.data as TemplateProps["content"]["about"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ about: a, dt }} render={(data) => {
              const { about: aa } = data;
              return (
                <AboutSectionInner
                  about={aa}
                  design_token={dt}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "about"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "benefits": {
        const b = sec.data as TemplateProps["content"]["benefits"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ benefits: b, dt }} render={(data) => {
              const { benefits: bb } = data;
              return (
                <BenefitsSectionInner
                  benefits={bb}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "benefits"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "faq": {
        const f = sec.data as TemplateProps["content"]["faq"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ faq: f, dt }} render={(data) => {
              const { faq: ff } = data;
              return (
                <FaqSectionInner
                  faq={ff}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === key}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "cta": {
        const c = sec.data as TemplateProps["content"]["cta"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ cta: c, onSubmitLead, leadSubmitting, leadSuccess, leadError, dt }} render={(data) => {
              const { cta: cc, onSubmitLead: osl, leadSubmitting: ls, leadSuccess: lsc, leadError: le } = data;
              return (
                <CtaSectionInner
                  cta={cc}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "cta"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  onSubmitLead={osl}
                  leadSubmitting={ls}
                  leadSuccess={lsc}
                  leadError={le}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "contact": {
        const c = sec.data as TemplateProps["content"]["contact"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ contact: c, footer: content.footer, hasWorks: Boolean(content.works), onSubmitLead, leadSubmitting, leadSuccess, leadError, dt }} render={(data) => {
              const { contact: cc, footer: cf, hasWorks, onSubmitLead: osl, leadSubmitting: ls, leadSuccess: lsc, leadError: le } = data;
              return (
                <ContactSectionInner
                  contact={cc}
                  footer={cf}
                  linkSuggestions={contactLinkSuggestions("", hasWorks, previewContactLinks)}
                  design_token={dt}
                  onSubmitLead={osl}
                  leadSubmitting={ls}
                  leadSuccess={lsc}
                  leadError={le}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "contact"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "testimonials": {
        const t = sec.data as TemplateProps["content"]["testimonials"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ testimonials: t, dt }} render={(data) => {
              const { testimonials: tt } = data;
              return (
                <TestimonialsSectionInner
                  testimonials={tt}
                  design_token={dt}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "testimonials"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                  language={language}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "menu": {
        const m = sec.data as TemplateProps["content"]["menu"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ menu: m, dt }} render={(data) => {
              const { menu: mm } = data;
              return (
                <MenuSectionInner
                  menu={mm}
                  design_token={dt}
            language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "menu"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "catalog": {
        const c = sec.data as TemplateProps["content"]["catalog"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ catalog: c, dt }} render={(data) => {
              const { catalog: cc } = data;
              return (
                <CatalogSectionInner
                  catalog={cc}
                  design_token={dt}
            language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "catalog"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "gallery": {
        const g = sec.data as TemplateProps["content"]["gallery"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ gallery: g, dt }} render={(data) => {
              const { gallery: gg } = data;
              return gg ? <GallerySection gallery={gg} design_token={dt} language={language} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={activeSection === "gallery"} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /> : null;
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "works": {
        const w = sec.data as TemplateProps["content"]["works"];
        return w ? (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ works: w, dt, industryPreview }} render={(data) => {
              const { works: ww, industryPreview: ip } = data;
              const isSampleWorks = Boolean(
                (ww as { _is_example?: boolean } | undefined)?._is_example ||
                  (Array.isArray(ww?.items) && ww.items.some((it) => (it as { _is_example?: boolean })._is_example)),
              );
              const resolvedWorks = ww && isSampleWorks && (ip?.works_title || ip?.works_item_label)
                ? {
                    ...ww,
                    title: ip.works_title ?? ww.title,
                    items: ip.works_item_label && Array.isArray(ww.items)
                      ? ww.items.map((it, idx) => ({
                          ...it,
                          title: (it as { _is_example?: boolean })._is_example ? `${ip.works_item_label} ${idx + 1}` : it.title,
                        }))
                      : ww.items,
                  }
                : ww;
              return <WorksSection works={resolvedWorks} design_token={dt} language={language} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={activeSection === "works"} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />;
            }} />
          </MemoPreviewSectionWrapper>
        ) : null;
      }
      case "stats": {
        const s = sec.data as TemplateProps["content"]["stats"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ stats: s, dt }} render={(data) => {
              const { stats: ss } = data;
              return (
                <StatsSectionInner
                  stats={ss}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "stats"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "skills": {
        const sk = sec.data as TemplateProps["content"]["skills"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ skills: sk, dt }} render={(data) => {
              const { skills: skk } = data;
              return (
                <SkillsSectionInner
                  skills={skk}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "skills"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "partners": {
        const p = sec.data as TemplateProps["content"]["partners"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ partners: p, dt }} render={(data) => {
              const { partners: pp } = data;
              return (
                <PartnersSectionInner
                  partners={pp}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "partners"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "pricing": {
        const pr = sec.data as TemplateProps["content"]["pricing"];
        return (
          <MemoPreviewSectionWrapper key={key} section={key} label={label} activeSection={activeSection} currentVariant={secVariant} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
            <MemoSectionContent content={{ pricing: pr, dt }} render={(data) => {
              const { pricing: ppr } = data;
              return (
                <PricingSectionInner
                  pricing={ppr}
                  design_token={dt}
                  language={language}
                  onUpdateField={onUpdateField}
                  isEditorMode={isEditorMode}
                  isSelected={activeSection === "pricing"}
                  collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                  onEditingStateChange={onEditingStateChange}
                />
              );
            }} />
          </MemoPreviewSectionWrapper>
        );
      }
      case "blog": {
        const b = sec.data as TemplateProps["content"]["blog"];
        return (
          <BlogPostsSection posts={b?.posts ?? []} layout={content.blog_layout} />
        );
      }
      default:
        return null;
    }
  };

  const preloaderVisual = React.useMemo(() => {
    if (isEditorMode || viewMode === "wizard") return null;
    return resolvePreloaderConfig(dt, header, content?.preloader);
  }, [dt, header, content?.preloader, isEditorMode, viewMode]);

  return (
    <FeatureMarkerProvider marker={getFeatureMarker(dt)}>
      <div data-site-theme={resolveSiteTheme(dt)} style={rootStyle}>
        {preloaderVisual && <SiteLoadingScreen visual={preloaderVisual} />}
        {(() => {
          const renderedSections = resolvedSections
            .filter((sec) => (editorChrome ?? isEditorMode) || !(dt?.layout?.hidden_sections ?? []).includes(sec.type))
            .filter((sec) => !arrivedSections || arrivedSections.includes(sec.type));
          const renderedSectionOrder = renderedSections.map((sec) => sec.type);
          return (
            <>
              <MemoPreviewSectionWrapper section="header"  activeSection={activeSection} currentVariant={getVariantFor("header")} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
                <HeaderSection header={header} design_token={dt} sectionOrder={withoutHidden(sectionOrder, dt)} hiddenSections={dt?.layout?.hidden_sections} language={language} onUpdateField={onUpdateField} isEditorMode={isEditorMode} editorChrome={editorChrome} isSelected={activeSection === "header"} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
              </MemoPreviewSectionWrapper>

              {renderedSections.map((sec) => {
                const arrivedIndex = arrivedSections?.indexOf(sec.type) ?? -1;
                const isStreaming = arrivedSections !== undefined && arrivedIndex !== -1;
                return (
                  <div
                    key={sec.type}
                    className={isStreaming ? "animate-slide-up" : ""}
                    style={isStreaming ? {
                      animationDelay: `${arrivedIndex * 60}ms`,
                      opacity: 0,
                      animationFillMode: "forwards",
                    } : undefined}
                  >
                    {renderSectionFromContent(sec)}
                  </div>
                );
              })}
            </>
          );
        })()}

        <MemoPreviewSectionWrapper section="footer"  activeSection={activeSection} currentVariant={getVariantFor("footer")} onSelectSection={onSelectSection} onRegenSection={onRegenSection} onUpdateVariant={onUpdateSectionVariant} isEditorMode={editorChrome ?? isEditorMode}>
          <FooterSection footer={footer ?? {}} design_token={dt} brand_name={header?.brand_name} logo_url={header?.logo_url} logo_icon={header?.icon} language={language} hasBlog={!!(content.blog?.posts?.length)} presentSections={footerPresentSections(content, withoutHidden(sectionOrder, dt))} contactAddress={content.contact?.address} contactMapsUrl={content.contact?.maps_url ?? undefined} contactOpeningHours={content.contact?.opening_hours} onUpdateField={onUpdateField} isEditorMode={isEditorMode} editorChrome={editorChrome} isSelected={activeSection === "footer"} collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
        </MemoPreviewSectionWrapper>

        <CartFab />
        <WAFloatingButton phone={content?.contact?.phone} isEditorMode={isEditorMode} onSubmitLead={onSubmitLead} brandName={content?.header?.brand_name} isPremium={isPremium} floatingType={dt?.layout?.floating_button} language={language} />
        <BackToTop isEditorMode={isEditorMode} editorChrome={editorChrome} />
      </div>
    </FeatureMarkerProvider>
  );
};

export function TemplateDynamicWithCart(props: TemplateProps & { previewMode?: boolean }) {
  const waPhone = props.content?.contact?.phone ?? "";
  const brandName = props.content?.header?.brand_name;
  const { onSubmitLead } = props;
  return (
    <CartProvider waPhone={waPhone} brandName={brandName} previewMode={props.previewMode} onSubmitLead={onSubmitLead} primaryColor={props.design_token?.palette?.primary ?? "#4F46E5"} language={props.language} payments={props.content?.payments} variant={props.design_token?.layout?.section_variants?.cart}>
      <TemplateDynamic {...props} />
    </CartProvider>
  );
}
