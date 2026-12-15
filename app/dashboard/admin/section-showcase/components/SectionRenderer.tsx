"use client";

import React from "react";
import type { DesignToken } from "@/components/templates/types";
import { MOCK_SHOWCASE_DATA, getShowcaseHero } from "../mock-data";

// Section Components
import HeroSection from "@/components/sections/hero";
import AboutSectionInner from "@/components/sections/about";
import BenefitsSectionInner from "@/components/sections/benefits";
import FaqSectionInner from "@/components/sections/faq";
import CtaSectionInner from "@/components/sections/cta";
import ContactSectionInner from "@/components/sections/contact";
import MenuSectionInner from "@/components/sections/menu";
import CatalogSectionInner from "@/components/sections/catalog";
import TestimonialsSectionInner from "@/components/sections/testimonials";
import GallerySection from "@/components/sections/gallery";
import WorksSection from "@/components/sections/works";
import StatsSectionInner from "@/components/sections/stats";
import PartnersSectionInner from "@/components/sections/partners";
import PricingSectionInner from "@/components/sections/pricing";
import HeaderSection from "@/components/sections/header";
import FooterSection from "@/components/sections/footer";
import { BlogPostsSection } from "@/components/templates/blog-section";
import { ProductKindProvider } from "@/components/sections/product/kind-config";

export interface SectionRendererProps {
  sectionKey: string;
  variantKey: string;
  designToken: DesignToken;
  zeroState?: boolean;
  catalogKind?: "product" | "menu";
}

export function SectionRenderer({
  sectionKey,
  variantKey,
  designToken,
  zeroState = false,
  catalogKind = "product",
}: SectionRendererProps) {
  const d = MOCK_SHOWCASE_DATA;

  switch (sectionKey) {
    case "hero":
      return (
        <HeroSection
          hero={(zeroState ? {} : getShowcaseHero(variantKey)) as any}
          contact={(zeroState ? undefined : d.contact) as any}
          onSubmitLead={() => Promise.resolve()}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "header": {
      const headerEl = (
        <HeaderSection
          header={d.header as any}
          design_token={designToken}
          sectionOrder={["hero", "about", "benefits", "catalog", "menu", "works", "pricing", "contact"]}
          language="id"
        />
      );
      if (variantKey === "transparent-overlay") {
        const heroVar =
          (designToken?.layout?.section_variants?.hero as string | undefined) ||
          designToken?.layout?.hero_style ||
          "centered";
        const needsDarkBackdrop =
          designToken?.theme_mode === "dark" ||
          [
            "full-bleed",
            "image-carousel",
            "carousel-split",
            "carousel-filmstrip",
            "video-bg",
            "product-showcase",
            "cinematic",
            "bento-grid",
          ].includes(heroVar);
        return (
          <div
            className="relative min-h-[108px] overflow-hidden"
            style={{
              background: needsDarkBackdrop
                ? "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)"
                : "var(--dt-bg, var(--background))",
            }}
          >
            {headerEl}
          </div>
        );
      }
      return headerEl;
    }

    case "about":
      return (
        <AboutSectionInner
          about={d.about as any}
          design_token={designToken}
          isEditorMode={false}
        />
      );

    case "benefits":
      return (
        <BenefitsSectionInner
          benefits={d.benefits as any}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "menu":
      return (
        <MenuSectionInner
          menu={d.menu as any}
          design_token={designToken}
          isEditorMode={false}
        />
      );

    case "catalog": {
      const isFnb = catalogKind === "menu";
      const catalogData = isFnb
        ? {
            eyebrow: d.menu.eyebrow,
            title: d.menu.title,
            subtitle: d.menu.subtitle,
            categories: d.menu.categories,
          }
        : d.catalog;

      return (
        <ProductKindProvider kind={isFnb ? "menu" : "product"}>
          <CatalogSectionInner
            catalog={catalogData as any}
            design_token={designToken}
            isEditorMode={false}
          />
        </ProductKindProvider>
      );
    }

    case "catalog-card-styles": {
      const CARD_STYLES = [
        { key: "standard",   label: "Standard",   desc: "Foto atas, teks di bawah — grid default" },
        { key: "overlay",    label: "Overlay",     desc: "Panel info di bawah foto, badge 🔥" },
        { key: "magazine",   label: "Magazine",    desc: "Foto portrait kiri, info kanan" },
        { key: "horizontal", label: "Horizontal",  desc: "Landscape, foto kiri, features 1-col" },
        { key: "minimal",    label: "Minimal",     desc: "Clean, tanpa feature pills" },
      ];
      // Use first catalog item for preview
      const previewItem = d.catalog.categories[0]?.items[0];
      if (!previewItem) return <div className="p-8 text-center text-muted-foreground text-sm">No catalog data</div>;

      return (
        <ProductKindProvider kind="product">
          <div className="py-10 px-6 space-y-10" style={{ background: "var(--dt-bg)", color: "var(--dt-text)" }}>
            <div className="text-center space-y-2 max-w-xl mx-auto">
              <h2 className="text-2xl font-black" style={{ color: "var(--dt-text)", fontFamily: "var(--dt-heading-font)" }}>Card Styles Preview</h2>
              <p className="text-sm" style={{ color: "color-mix(in srgb, var(--dt-text) 60%, transparent)" }}>
                Semua card_style dirender dengan produk yang sama. Pilih via Design Token → layout.card_style.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {CARD_STYLES.map(({ key, label, desc }) => {
                const token = {
                  ...designToken,
                  layout: { ...(designToken.layout ?? {}), card_style: key as any, section_variants: { ...(designToken.layout?.section_variants ?? {}), catalog: variantKey as any } },
                };
                return (
                  <div key={key} className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: "color-mix(in srgb, var(--dt-primary) 15%, transparent)", color: "var(--dt-primary)" }}>{label}</span>
                      <span className="text-[11px]" style={{ color: "color-mix(in srgb, var(--dt-text) 50%, transparent)" }}>{desc}</span>
                    </div>
                    <CatalogSectionInner
                      catalog={{
                        eyebrow: "Card Style",
                        title: label,
                        categories: [{
                          id: "preview",
                          name: "Preview",
                          items: [previewItem],
                        }],
                      } as any}
                      design_token={token}
                      isEditorMode={false}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </ProductKindProvider>
      );
    }

    case "works":
      return (
        <WorksSection
          works={d.works as any}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "gallery":
      return (
        <GallerySection
          gallery={d.gallery as any}
          design_token={designToken}
          isEditorMode={false}
        />
      );

    case "stats":
      return (
        <StatsSectionInner
          stats={d.stats as any}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "testimonials":
      return (
        <TestimonialsSectionInner
          testimonials={d.testimonials as any}
          design_token={designToken}
          isEditorMode={false}
        />
      );

    case "partners":
      return (
        <PartnersSectionInner
          partners={d.partners as any}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "pricing":
      return (
        <PricingSectionInner
          pricing={d.pricing as any}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "faq":
      return (
        <FaqSectionInner
          faq={d.faq as any}
          design_token={designToken}
          isEditorMode={false}
        />
      );

    case "cta":
      return (
        <CtaSectionInner
          cta={d.cta as any}
          design_token={designToken}
          isEditorMode={false}
        />
      );

    case "contact":
      return (
        <ContactSectionInner
          contact={d.contact as any}
          design_token={designToken}
          language="id"
          isEditorMode={false}
        />
      );

    case "footer":
      return (
        <FooterSection
          footer={d.footer as any}
          design_token={designToken}
          language="id"
        />
      );

    case "blog":
      return (
        <BlogPostsSection
          posts={d.blog.posts as any}
          layout={variantKey as any}
        />
      );

    default:
      return (
        <div className="p-8 text-center text-sm text-muted-foreground">
          Section renderer belum terdaftar untuk: <code>{sectionKey}</code>
        </div>
      );
  }
}

