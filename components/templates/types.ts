import type { HeroStyle } from "../sections/hero/meta";
import type { AboutVariant } from "../sections/about/variants";
import type { FooterVariant } from "../sections/footer/variants";
import type { HeaderVariant } from "../sections/header/variants";
import type { ContactVariant } from "../sections/contact/variants";
import type { CatalogVariant } from "../sections/catalog/variants";
import type { MenuVariant } from "../sections/menu/variants";
import type { PricingVariant } from "../sections/pricing/variants";
import type { PartnersVariant } from "../sections/partners/variants";
import type { SkillsVariant } from "../sections/skills/variants";
import type { StatsVariant } from "../sections/stats/variants";
import type { FaqVariant } from "../sections/faq/variants";
import type { CtaVariant } from "../sections/cta/variants";
import type { TestimonialsVariant } from "../sections/testimonials/variants";
import type { BenefitsVariant } from "../sections/benefits/variants";
import type { PreloaderContent } from "webjoz-ui";

export interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
  avatar_initials: string;
  avatar_color: string;
  company?: string | null;
  logo_url?: string | null;
  /** Set when imported from Google Reviews or manual copy */
  avatar_url?: string | null;
  rating?: number | null;
  source?: "google" | "manual" | null;
  /** YouTube/Vimeo URL for video/UGC testimonials (video-wall variant) */
  video_url?: string | null;
}

export interface BenefitItem {
  title: string;
  description: string;
  icon?: string;
  stat?: string;
  stat_label?: string;
  image_url?: string | null;
}

export interface FaqItem {
  question: string;
  answer: string;
  category?: string | null;
}

export type PaymentMethodType = "transfer" | "qris" | "ewallet" | "cod" | "card" | "other";

export interface PaymentMethod {
  type: PaymentMethodType;
  label: string;
  /** Bank account number / QRIS link / wallet id / COD note — filled by merchant */
  detail?: string;
  /** QRIS image (uploaded/base64) — shown when type === "qris" */
  image?: string;
  /** false = tidak dicentang penjual; isiannya tetap disimpan. */
  enabled?: boolean;
}

export interface PaymentConfig {
  title?: string;
  /** Set false to hide the whole payment & shipping block (cart + footer). Default: true. */
  show?: boolean;
  methods?: PaymentMethod[];
  shipping_note?: string;
  return_policy?: string;
}

export interface ImageCredit {
  name: string;
  url: string;
}

export interface ItemVariantOption {
  id: string;
  name: string;
  price_delta?: number;
  price_display?: string;
  /** When false, the option is sold out and cannot be selected. */
  is_available?: boolean;
}

export interface ItemVariantGroup {
  id: string;
  name: string;
  type: "single" | "multiple";
  /** When true, at least one option must be selected. Honored only if explicitly true. */
  required?: boolean;
  /** Minimum options to select. Defaults to 1 when `required`, else 0. */
  min?: number;
  /** Maximum options to select. Defaults to 1 for `single`, else option count. */
  max?: number;
  options: ItemVariantOption[];
}

export interface CatalogEntryBase {
  id?: string;
  name: string;
  description?: string;
  price?: string;
  price_display?: string;
  price_amount?: number | null;
  promo_price?: string | null;
  promo_price_display?: string | null;
  promo_price_amount?: number | null;
  discount_label?: string | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  image_credit?: ImageCredit | null;
  badge?: string | null;
  is_available?: boolean;
  sort_order?: number;
  variant_groups?: ItemVariantGroup[] | null;
}

export interface MenuItem extends CatalogEntryBase {
  tags?: string[] | null;
  delivery_platforms?: { name: string; url: string }[] | null;
}

export interface MenuCategory {
  id?: string;
  name: string;
  sort_order?: number;
  items: MenuItem[];
}

export interface CatalogItem extends CatalogEntryBase {
  features?: string[] | null;
  capacity?: number | null;
  tags?: string[] | null;
  delivery_platforms?: { name: string; url: string }[] | null;
}

export interface CatalogCategory {
  id?: string;
  name: string;
  sort_order?: number;
  items: CatalogItem[];
}

export interface GalleryItem {
  image_url?: string | null;
  video_url?: string | null;
  caption?: string;
  alt_text?: string;
  image_credit?: ImageCredit | null;
}

export interface WorksItem {
  title: string;
  category?: string;
  year?: string;
  client?: string;
  description?: string;
  image_url?: string | null;
  project_url?: string;
  /** Link video proyek: YouTube, Vimeo, atau file .mp4/.webm. Tidak pernah diisi AI. */
  video_url?: string | null;
  alt_text?: string;
}

export interface StatItem {
  value: string;
  label: string;
  description?: string;
  icon?: string;
}

export interface SkillItem {
  label: string;
  level?: "beginner" | "intermediate" | "expert";
  icon?: string | null;
  /** Skill contoh: selama sama dengan `label`, tidak ikut tayang. */
  _example_label?: string;
}

export interface SkillGroup {
  name: string;
  items: SkillItem[];
}

export interface PartnerItem {
  name: string;
  logo_url?: string | null;
  url?: string | null;
  category?: string | null;
}

export interface PricingPlan {
  name: string;
  price: string;
  period?: string;
  description?: string;
  features: string[];
  cta_text?: string;
  cta_url?: string;
  is_featured?: boolean;
  badge?: string | null;
}

export type GalleryLayout = "grid" | "masonry" | "carousel";
export type WorksLayout = "grid" | "masonry" | "featured-grid" | "showcase-featured" | "bento" | "editorial" | "carousel" | "full-width";
export type BlogLayout = "grid" | "list" | "featured" | "minimal";

export interface IconHighlightPair {
  icon: string;
  text: string;
}

/** Hero business-case block (HERO_ACCESSORY_PLAN.md §4).
 *  V1: price | availability | skill_tags. V2 (gated): rating | menu_highlight. */
export interface HeroAccessory {
  type: "price" | "availability" | "rating" | "skill_tags" | "menu_highlight";
  label?: string;
  value?: string;
  /** Untuk type "skill_tags": daftar keahlian; untuk "menu_highlight": daftar menu unggulan. */
  tags?: string[];
  [key: string]: unknown;
}

/** Hero Tech SaaS mockup dashboard widget configuration. */
export interface HeroDashboardWidget {
  hidden?: boolean;
  tab_analytics_label?: string;
  tab_deploy_label?: string;
  tab_monitor_label?: string;
  monitor_uptime_value?: string;
  monitor_uptime_label?: string;
  monitor_latency_value?: string;
  monitor_latency_label?: string;
  monitor_errors_value?: string;
  monitor_errors_label?: string;
  deploy_step_1?: string;
  deploy_step_2?: string;
  deploy_step_3?: string;
  [key: string]: unknown;
}

export interface DesignToken {
  palette?: {
    primary?: string;
    accent?: string;
    background?: string;
    surface?: string;
    text?: string;
  };
  /** Optional separate palette for dark mode. When present and theme_mode === 'dark',
   *  buildCssVars uses these colors directly instead of swapping light palette. */
  dark_palette?: {
    primary?: string;
    accent?: string;
    background?: string;
    surface?: string;
    text?: string;
  };
  typography?: {
    heading_font?: string;
    body_font?: string;
    heading_font_url?: string;
    body_font_url?: string;
    heading_weight?: string;
    heading_size_hero?: string;
    heading_style?: string;
    heading_transform?: string;
    heading_tracking?: string;
  };
  layout?: {
    entity?: "individual" | "organization";
    /** Individual portfolio intent chosen in the wizard; drives header/hero CTA. */
    portfolio_goal?: "hire" | "clients" | "both" | "brand";
    hero_style?: HeroStyle;
    section_spacing?: "compact" | "normal" | "relaxed";
    corner_radius?: "sharp" | "soft" | "rounded";
    show_color_mode_toggle?: boolean;
    color_mode_toggle_variant?: "circle" | "pill" | "capsule-glass" | "square-soft";
    /** Sections whose variant the user picked by hand; kept on design regenerate. */
    section_variants_manual?: Record<string, boolean>;
    section_variants?: {
      cart?: "popover" | "drawer" | "bottom-sheet";
      item_detail?: "classic" | "bottom-sheet" | "gallery";
      hero?: HeroStyle;
      about?: AboutVariant;
      benefits?: BenefitsVariant;
      testimonials?: TestimonialsVariant;
      cta?: CtaVariant;
      faq?: FaqVariant;
      gallery?: "grid" | "masonry" | "carousel" | "lightbox-story" | "before-after-slider" | "video-grid";
      works?: "grid" | "masonry" | "featured-grid" | "showcase-featured";
      menu?: MenuVariant;
      catalog?: CatalogVariant;
      stats?: StatsVariant;
      skills?: SkillsVariant;
      partners?: PartnersVariant;
      pricing?: PricingVariant;
      contact?: ContactVariant;
      header?: HeaderVariant;
      footer?: FooterVariant;
    };
    section_order?: string[];
    hidden_sections?: string[];
    nav_hidden_sections?: string[];
    engine?: "default" | "storytelling" | "showcase" | "minimal";
    /**
     * Controls which floating action button appears on the live site.
     * "none"         → no floating button
     * "whatsapp"     → simple green WA button (requires contact.phone)
     * "chat_bubble"  → premium interactive WA chat widget (requires pro plan + contact.phone)
     * "whatsapp_pill" → expandable right-docked pill tab (expands on hover/tap)
     */
    floating_button?: "none" | "whatsapp" | "chat_bubble" | "contact_link" | "whatsapp_pill";
    /**
     * Icon/marker gaya untuk checklist fitur di kartu produk/layanan (catalog & menu).
     * - "check"    → centang klasik ✓ (default)
     * - "dot"      → titik solid minimalis •
     * - "sparkle"  → bintang / sparkle ✦ (premium/eksklusif)
     * - "plus"     → plus + (paket/bundling)
     * - "shield"   → tameng / verified (medis, garansi)
     * - "diamond"  → berlian ◆ (mewah/elegan)
     * - "arrow"    → panah mini › (dinamis/tech)
     * - "leaf"     → daun organik (natural/eco)
     */
    feature_marker?: "check" | "dot" | "sparkle" | "plus" | "shield" | "diamond" | "arrow" | "leaf";
    /**
     * Gaya visual kartu item pada section catalog/menu.
     * - "standard"   → vertikal klasik: gambar atas, konten bawah (default, all-purpose)
     * - "horizontal" → gambar kiri, konten kanan — cocok untuk menu/service list
     * - "minimal"    → bersih tanpa border, harga prominens — cocok untuk fashion/lifestyle
     * - "overlay"    → gambar fullbleed, teks overlay bawah — cocok untuk kuliner visual
     * - "magazine"   → asimetris, gambar besar kiri — cocok untuk editorial/premium
     */
    card_style?: "standard" | "horizontal" | "minimal" | "overlay" | "magazine";
  };
  mood?: string;
  theme_mode?: 'light' | 'dark';
}

export interface ContentSection {
  type: string;
  variant?: string;
  data: Record<string, any>;
}

export type SiteViewMode = "public" | "wizard" | "editor";

export interface TemplateProps {
  content: {
    sections?: ContentSection[];
    blog_layout?: BlogLayout;
    blog?: {
      posts: Array<{
        id: number;
        title: string;
        slug: string;
        excerpt: string;
        content_html: string;
        cover_image_url?: string;
        published_at: string;
        created_at: string;
      }>;
    };
    preloader?: PreloaderContent;
    header: {
      brand_name: string;
      nav_cta_text: string;
      nav_cta_hidden?: boolean;
      nav_cta_href?: string;
      icon?: string;
      logo_url?: string;
      logo_url_light?: string;
      tagline?: string;
      nav_labels?: Record<string, string>;
      /** CV/resume link lives in the header so it can replace the contact CTA. */
      cv_url?: string;
      cv_label?: string;
    };
    hero: {
      headline: string;
      subheadline: string;
      cta_text: string;
      cta_url: string;
      image_url?: string;
      /** Direct video URL (mp4/webm) for the video-bg hero variant. */
      video_url?: string | null;
      images?: string[];
      image_credits?: Array<ImageCredit | null>;
      image_captions?: string[];
      image_hidden?: boolean[];
      image_credit?: ImageCredit | null;
      eyebrow?: string;
      cta_secondary_text?: string;
      cta_secondary_url?: string;
      badge_text?: string;
      description?: string;
      stats?: Array<{ value: string; label: string }>;
      opening_hours?: string;
      launch_label?: string;
      background_color?: string;
      accessory?: HeroAccessory | null;
      dashboard_widget?: HeroDashboardWidget | null;
      cv_url?: string;
      cv_label?: string;
    };
    about: {
      title: string;
      body: string;
      image_url?: string | null;
      image_credit?: ImageCredit | null;
      icon?: string;
      eyebrow?: string;
      textAlign?: "left" | "center" | "right";
      highlight_stat_1?: { value: string; label: string };
      highlight_stat_2?: { value: string; label: string };
      highlight_stat_3?: { value: string; label: string };
      milestones?: Array<{ year: string; title: string; company?: string; description?: string }>;
      education?: import("@/lib/credentials").EducationItem[];
      certifications?: import("@/lib/credentials").CertificationItem[];
      /** Field names (e.g. "milestones") that are still system-generated samples. */
      _example_fields?: string[];
      team_members?: Array<{ name: string; role: string; photo_url?: string | null }>;
      cv_url?: string;
      cv_label?: string;
    };
    benefits: {
      title: string;
      items: BenefitItem[];
      eyebrow?: string;
      subtitle?: string;
      textAlign?: "left" | "center" | "right";
      image_url?: string | null;
      cta_text?: string | null;
      cta_url?: string | null;
      comparison?: {
        feature_label?: string;
        column_a_label: string;
        column_b_label: string;
        rows: Array<{ label: string; value_a: string; value_b: string }>;
      };
    };
    testimonials?: {
      title: string;
      eyebrow?: string;
      items: TestimonialItem[];
      variant?: string;
      subtitle?: string;
      _is_example?: boolean;
    };
    faq: {
      title: string;
      items: FaqItem[];
    };
    cta: {
      headline: string;
      button_text: string;
      button_url: string;
      eyebrow?: string;
      subheadline?: string;
      trust_signal?: string;
      image_url?: string | null;
    };
    contact: {
      title: string;
      eyebrow?: string;
      subtitle?: string;
      form_title?: string;
      button_text?: string;
      secondary_form_title?: string;
      whatsapp_card_title?: string;
      show_whatsapp_card?: boolean;
      address: string;
      phone: string;
      email: string;
      image_url?: string | null;
      image_credit?: ImageCredit | null;
      maps_url?: string | null;
      /** Kota/area layanan; dipakai peta saat lokasi belum dipilih. */
      service_area?: string | null;
      opening_hours?: string;
      align?: "left" | "center" | "right" | null;
      form_position?: "right" | "left" | "stack" | null;
      map_layout?: "inline" | "full" | null;
      show_lead_form?: boolean;
      show_map?: boolean;
      map_tile_style?: string;
    };
    footer?: {
      brand_name?: string;
      tagline?: string;
      copyright_text?: string;
      social_links?: Array<{ platform: string; url: string }>;
      slogan?: string;
      cta_text?: string;
      newsletter_title?: string;
      newsletter_description?: string;
      social_title?: string;
      [key: string]: unknown;
    };
    menu?: {
      title: string;
      eyebrow?: string;
      subtitle?: string;
      kind?: "menu" | "product" | "service" | "lodging";
      categories: MenuCategory[];
    };
    catalog?: {
      title: string;
      eyebrow?: string;
      subtitle?: string;
      kind?: "menu" | "product" | "service" | "lodging";
      categories: CatalogCategory[];
    };
    gallery?: {
      title: string;
      eyebrow?: string;
      items: GalleryItem[];
      layout?: "grid" | "masonry" | "carousel" | "lightbox-story";
      autoplay_speed?: number;
      show_dots?: boolean;
      show_arrows?: boolean;
    };
    works?: {
      title: string;
      eyebrow?: string;
      subtitle?: string;
      layout?: WorksLayout;
      items: WorksItem[];
      _is_example?: boolean;
    };
    stats?: {
      title?: string;
      eyebrow?: string;
      subtitle?: string;
      items: StatItem[];
      _is_example?: boolean;
    };
    skills?: {
      title?: string;
      eyebrow?: string;
      subtitle?: string;
      groups: SkillGroup[];
      _is_example?: boolean;
    };
    partners?: {
      title?: string;
      eyebrow?: string;
      subtitle?: string;
      items: PartnerItem[];
      _is_example?: boolean;
    };
    pricing?: {
      title: string;
      eyebrow?: string;
      subtitle?: string;
      plans: PricingPlan[];
      _is_example?: boolean;
    };
    seo?: {
      title?: string;
      description?: string;
      favicon_url?: string;
      og_image_url?: string;
      keywords?: string[];
      og_type?: string;
      og_locale?: string;
      og_site_name?: string;
      twitter_card?: string;
      robots?: string;
      canonical_path?: string;
    };
    payments?: PaymentConfig;
  };
  design_token?: DesignToken | null;
  onSubmitLead?: (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
    shipping_address?: string;
    notes?: string;
    type?: string;
    total_amount?: number | null;
    payload?: string;
  }) => Promise<string | void>;
  leadSubmitting?: boolean;
  leadSuccess?: boolean;
  leadError?: string | null;
  activeSection?: string;
  onSelectSection?: (section: string) => void;
  onRegenSection?: (section: string) => void;
  onUpdateField?: (section: string, key: string, value: any) => void;
  onUpdateSectionVariant?: (section: string, value: string) => void;
  collapseSheetForInlineEdit?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  /**
   * Explicit site view mode:
   * - "public": visitor facing, read-only
   * - "wizard": inline content editing only, no canvas editor chrome
   * - "editor": full dashboard canvas editor with all editing affordances
   */
  viewMode?: SiteViewMode;
  isEditorMode?: boolean;
  /** Chrome editor (outline, label, regen, visibility, reorder). Default = isEditorMode. Wizard set false. */
  editorChrome?: boolean;
  /**
   * Daftar nama section yang sudah diterima dari SSE stream.
   * undefined → bukan mode streaming, semua section langsung dianggap "sudah ada"
   * (dipakai di editor/saved-site, bukan saat live generate).
   * Saat ada array, section yang TIDAK ada di sini belum ditampilkan,
   * supaya efek "dibangun bertahap" terlihat sesuai urutan SSE dari backend.
   */
  arrivedSections?: string[];
  /**
   * Apakah user/tenant ini memiliki plan premium/pro.
   * true  → fitur premium aktif (contoh: WA Chat Widget interaktif)
   * false → fitur standar saja (contoh: simple floating WA button)
   * Belum diwire dari plan backend — menyusul. Default: false.
   */
  isPremium?: boolean;
  /**
   * Hanya diisi ketika template dirender dalam dashboard editor.
   * Dipakai untuk meng-resolve URL /preview/[id]/blog.
   */
  editorSiteId?: number | null;
  /** Bahasa situs (id | en) untuk static chrome rendering */
  language?: "id" | "en";
  /** Host/domain situs tenant (cth. "namabisnis.webjoz.com") — dipakai preview SEO editor */
  tenantDomain?: string;
}
