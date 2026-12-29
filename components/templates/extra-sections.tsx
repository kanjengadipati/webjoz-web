import React from "react";
import type { TemplateProps } from "./types";
import { MemoPreviewSectionWrapper } from "./editor";
import { getSectionVariant } from "./helpers";
import { BlogPostsSection } from "./blog-section";
import StatsSection from "../sections/stats";
import SkillsSection from "../sections/skills";
import PartnersSection from "../sections/partners";
import PricingSection from "../sections/pricing";

type ExtraSectionProps = Pick<
  TemplateProps,
  | "content" | "design_token" | "language" | "activeSection" | "onSelectSection" | "onRegenSection"
  | "onUpdateSectionVariant" | "onUpdateField" | "isEditorMode" | "editorChrome"
  | "collapseSheetForInlineEdit" | "onEditingStateChange"
>;

/** Renderer section yang dipakai bersama oleh template non-dynamic. */
export function extraSectionNodes({
  content, design_token, language, activeSection, onSelectSection, onRegenSection,
  onUpdateSectionVariant, onUpdateField, isEditorMode = false, editorChrome,
  collapseSheetForInlineEdit, onEditingStateChange,
}: ExtraSectionProps): Record<string, React.ReactNode> {
  const dt = design_token ?? null;
  const { stats, skills, partners, pricing, blog, blog_layout } = content;

  const common = (key: string) => ({
    design_token: dt,
    language,
    onUpdateField,
    isEditorMode,
    isSelected: activeSection === key,
    collapseSheetForInlineEdit,
    onEditingStateChange,
  });

  const wrap = (key: string, label: string, node: React.ReactNode) => (
    <MemoPreviewSectionWrapper
      section={key}
      label={label}
      activeSection={activeSection}
      currentVariant={getSectionVariant(dt, key)}
      onSelectSection={onSelectSection}
      onRegenSection={onRegenSection}
      onUpdateVariant={onUpdateSectionVariant}
      isEditorMode={editorChrome ?? isEditorMode}
    >
      {node}
    </MemoPreviewSectionWrapper>
  );

  return {
    stats: stats ? wrap("stats", "Statistik", <StatsSection stats={stats} {...common("stats")} />) : null,
    skills: skills ? wrap("skills", "Keahlian", <SkillsSection skills={skills} {...common("skills")} />) : null,
    partners: partners ? wrap("partners", "Mitra / Klien", <PartnersSection partners={partners} {...common("partners")} />) : null,
    pricing: pricing ? wrap("pricing", "Paket & Harga", <PricingSection pricing={pricing} {...common("pricing")} />) : null,
    blog: blog?.posts?.length ? <BlogPostsSection posts={blog.posts} layout={blog_layout} /> : null,
  };
}
