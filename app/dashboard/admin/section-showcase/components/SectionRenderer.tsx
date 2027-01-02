"use client";

import React from "react";
import { ShoppingBag } from "lucide-react";
import { ItemDetailStage } from "@/components/item-detail-preview";
import type { DesignToken } from "@/components/templates/types";
import { MenuCatalogCard } from "@/components/templates/shared";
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
import { DARK_HEROES } from "@/components/sections/header/hero-tone";
import FooterSection from "@/components/sections/footer";
import { BlogPostsSection } from "@/components/templates/blog-section";
import { ProductKindProvider } from "@/components/sections/product/kind-config";
import { CartProvider } from "@/components/cart";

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
          designToken?.theme_mode === "dark" || DARK_HEROES.has(heroVar);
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

    case "catalog-cart-styles": {
      const CART_STYLES: { key: "popover" | "drawer" | "bottom-sheet"; label: string; desc: string }[] = [
        { key: "popover",      label: "Popover",      desc: "Panel kecil di pojok kanan atas" },
        { key: "drawer",       label: "Drawer",       desc: "Panel setinggi layar dari sisi kanan" },
        { key: "bottom-sheet", label: "Lembar Bawah", desc: "Panel yang menempel di bawah layar" },
      ];
      const sampleItem = d.catalog.categories[0]?.items[0];
      const demoItems = sampleItem
        ? [
            {
              key: "demo-1",
              id: sampleItem.id ?? "demo-1",
              name: sampleItem.name,
              price: sampleItem.price ?? "Rp 150.000",
              priceAmount: sampleItem.price_amount ?? 150000,
              category: d.catalog.categories[0]?.name ?? "Produk",
              qty: 1,
            },
          ]
        : [];
      return (
        <div className="py-10 px-6 space-y-10" style={{ background: "var(--dt-bg)", color: "var(--dt-text)" }}>
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl font-black" style={{ color: "var(--dt-text)", fontFamily: "var(--dt-heading-font)" }}>Cart Styles Preview</h2>
            <p className="text-sm" style={{ color: "color-mix(in srgb, var(--dt-text) 60%, transparent)" }}>
              Semua varian keranjang belanja (section_variants.cart) dengan item contoh.
            </p>
          </div>
          <div className="space-y-8 max-w-6xl mx-auto">
            {CART_STYLES.map(({ key, label, desc }) => (
              <div key={key} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full" style={{ background: "color-mix(in srgb, var(--dt-primary) 15%, transparent)", color: "var(--dt-primary)" }}>{label}</span>
                  <span className="text-xs" style={{ color: "color-mix(in srgb, var(--dt-text) 60%, transparent)" }}>{desc}</span>
                </div>
                <div className="relative h-[420px] overflow-hidden rounded-xl border border-border/60" style={{ background: "var(--dt-surface)" }}>
                  <CartProvider
                    waPhone="6281234567890"
                    brandName="Demo Store"
                    previewMode
                    variant={key}
                    demoItems={demoItems}
                    primaryColor={designToken?.palette?.primary || "#2563eb"}
                  >
                    <div className="p-6 text-xs opacity-60">Area konten halaman…</div>
                  </CartProvider>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "catalog-card-styles": {
      const CARD_STYLES: { key: "grid" | "overlay" | "magazine" | "horizontal" | "minimal"; label: string; desc: string; wide?: boolean }[] = [
        { key: "grid",       label: "Standard",   desc: "Foto atas, teks di bawah — grid default" },
        { key: "overlay",    label: "Overlay",    desc: "Foto penuh, info di atas foto, tombol bulat" },
        { key: "minimal",    label: "Minimal",    desc: "Tanpa kotak, foto tinggi, info seperlunya" },
        { key: "magazine",   label: "Magazine",   desc: "Foto portrait kiri, info kanan", wide: true },
        { key: "horizontal", label: "Horizontal", desc: "Baris ringkas, foto kecil, tombol kecil", wide: true },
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {CARD_STYLES.map(({ key, label, desc, wide }) => (
                <div key={key} className={`flex flex-col gap-3 ${wide ? "md:col-span-2 lg:col-span-3 max-w-2xl" : ""}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full" style={{ background: "color-mix(in srgb, var(--dt-primary) 15%, transparent)", color: "var(--dt-primary)" }}>{label}</span>
                    <span className="text-xs" style={{ color: "color-mix(in srgb, var(--dt-text) 60%, transparent)" }}>{desc}</span>
                  </div>
                  <MenuCatalogCard
                    item={{
                      id: `card-style-${key}`,
                      name: previewItem.name,
                      price: previewItem.price,
                      priceAmount: previewItem.price_amount,
                      promoPriceAmount: previewItem.promo_price_amount,
                      description: previewItem.description,
                      category: d.catalog.categories[0]?.name,
                      image_url: previewItem.image_url,
                      badge: previewItem.badge || "Best Seller",
                      features: previewItem.features,
                    }}
                    icon={ShoppingBag}
                    layout={key}
                    styles={{
                      className: "group transition-all duration-300 flex flex-col justify-between",
                      style: { background: "var(--dt-surface)", border: "1px solid var(--dt-border)", borderRadius: "var(--dt-radius)", overflow: "hidden" },
                      image: { className: "w-full aspect-[4/3] object-cover transition-transform duration-500 group-hover:scale-105" },
                      content: { className: "p-4 flex flex-col flex-1 justify-between min-w-0" },
                      header: { className: "flex items-start justify-between gap-2 mb-2 min-w-0" },
                      title: { className: "font-bold text-sm leading-tight line-clamp-2", style: { color: "var(--dt-text)", fontFamily: "var(--dt-heading-font)" } },
                      description: { className: "text-xs leading-relaxed line-clamp-2", style: { color: "var(--dt-text-muted)" } },
                      price: { className: "shrink-0 text-xs font-bold px-2.5 py-1 rounded-full", style: { background: "color-mix(in srgb, var(--dt-primary) 12%, transparent)", color: "var(--dt-primary)" } },
                      button: { className: "mt-3 w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer", style: { background: "var(--dt-primary)", color: "var(--dt-primary-foreground)", border: "none" } },
                    }}
                    isEditorMode={false}
                  />
                </div>
              ))}
            </div>
          </div>
        </ProductKindProvider>
      );
    }

    case "item_detail":
      return (
        <ItemDetailStage
          variant={variantKey}
          item={d.catalog.categories[0]?.items[0]}
          kind="product"
          language="id"
        />
      );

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

