"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { SIDEBAR_FIELD_CLASS } from "./shared";
import { SidebarField } from "@/components/sidebar-field";
import type { BaseSectionFormProps } from "./types";
import { stampSample } from "@/lib/sample-content";

export function PartnersSectionForm({
  content,
  updateField,
  needsAttention,
  fieldClass,
  fieldUndoStacks,
  undoField,
}: BaseSectionFormProps) {
  const { t, locale } = useI18n();
  const undo = (key: string) => (fieldUndoStacks?.[`partners.${key}`]?.length ? () => undoField?.("partners", key) : undefined);
  const undoCount = (key: string) => fieldUndoStacks?.[`partners.${key}`]?.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-primary/20 bg-primary/10 px-3 py-2.5 text-[12px] leading-relaxed text-primary">
        <p className="font-semibold text-primary">{locale === "en" ? "🤝 Partners & Clients Section" : "🤝 Section Mitra & Klien"}</p>
        <p className="mt-1 text-primary/80">
          {locale === "en" ? "Showcase logos or names of brands you have worked with, key clients, or media coverage." : "Tampilkan logo atau nama brand yang pernah bekerja sama, klien utama, atau media yang meliput."}
        </p>
      </div>

      <div className="space-y-3">
        <SidebarField
          section="partners"
          fieldKey="eyebrow"
          label="Eyebrow"
          value={content.partners?.eyebrow || ""}
          onChange={(v) => updateField("partners", "eyebrow", v)}
          placeholder={t("dashboard.sitesEditor.phPartnersEyebrow")}
          needsAttention={needsAttention?.("partners.eyebrow")}
          inputClassName={fieldClass?.("partners.eyebrow", `${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground`) || `${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground`}
          undoCount={undoCount("eyebrow")}
          onUndo={undo("eyebrow")}
        />
        <SidebarField
          section="partners"
          fieldKey="title"
          label={locale === "en" ? "Section Title" : "Judul Section"}
          value={content.partners?.title || ""}
          onChange={(v) => updateField("partners", "title", v)}
          placeholder={t("dashboard.sitesEditor.phPartnersSectionTitle")}
          needsAttention={needsAttention?.("partners.title")}
          inputClassName={fieldClass?.("partners.title", `${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground`) || `${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground`}
          undoCount={undoCount("title")}
          onUndo={undo("title")}
        />
        <SidebarField
          section="partners"
          fieldKey="subtitle"
          label={locale === "en" ? "Subtitle (Optional)" : "Subjudul (Opsional)"}
          value={content.partners?.subtitle || ""}
          onChange={(v) => updateField("partners", "subtitle", v)}
          placeholder={t("dashboard.sitesEditor.phPartnersSubtitle")}
          needsAttention={needsAttention?.("partners.subtitle")}
          inputClassName={fieldClass?.("partners.subtitle", `${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground`) || `${SIDEBAR_FIELD_CLASS} border-border text-sidebar-foreground`}
          undoCount={undoCount("subtitle")}
          onUndo={undo("subtitle")}
        />
      </div>

      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] uppercase tracking-wide font-semibold text-sidebar-muted-foreground">Daftar Mitra / Brand</label>
          <button
            type="button"
            onClick={() => {
              const items = [
                ...(content.partners?.items || []),
                stampSample("partners", { name: "Nama Brand", category: "", url: null, logo_url: null }),
              ];
              updateField("partners", "items", items);
            }}
            className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Mitra
          </button>
        </div>

        {(content.partners?.items || []).map((partner: any, idx: number) => (
          <div key={idx} className="p-3 border border-border rounded-xl space-y-2 bg-muted/40">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-sidebar-subtle-foreground">Mitra #{idx + 1}</span>
              <button
                type="button"
                onClick={() => {
                  const items = (content.partners?.items || []).filter((_: any, i: number) => i !== idx);
                  updateField("partners", "items", items);
                }}
                className="text-red-400 hover:text-red-300 text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Hapus
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-sidebar-muted-foreground mb-0.5 block">{locale === "en" ? "Brand / Partner Name" : "Nama Brand / Mitra"}</label>
                <input
                  type="text"
                  value={partner.name || ""}
                  onChange={(e) => {
                    const items = [...(content.partners?.items || [])];
                    items[idx] = { ...items[idx], name: e.target.value };
                    updateField("partners", "items", items);
                  }}
                  placeholder={t("dashboard.sitesEditor.phPartnersBrandName")}
                  className="w-full px-2 py-1 border border-border rounded text-[12px] outline-none focus:border-primary/60 bg-transparent text-sidebar-foreground"
                />
              </div>
              <div>
                <label className="text-[10px] text-sidebar-muted-foreground mb-0.5 block">{locale === "en" ? "Category / Industry" : "Kategori / Industri"}</label>
                <input
                  type="text"
                  value={partner.category || ""}
                  onChange={(e) => {
                    const items = [...(content.partners?.items || [])];
                    items[idx] = { ...items[idx], category: e.target.value };
                    updateField("partners", "items", items);
                  }}
                  placeholder={t("dashboard.sitesEditor.phPartnersCategory")}
                  className="w-full px-2 py-1 border border-border rounded text-[12px] outline-none focus:border-primary/60 bg-transparent text-sidebar-foreground"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-sidebar-muted-foreground mb-0.5 block">{locale === "en" ? "Website Link (Optional)" : "Tautan Website (Opsional)"}</label>
              <input
                type="text"
                value={partner.url || ""}
                onChange={(e) => {
                  const items = [...(content.partners?.items || [])];
                  items[idx] = { ...items[idx], url: e.target.value || null };
                  updateField("partners", "items", items);
                }}
                placeholder="https://example.com"
                className="w-full px-2 py-1 border border-border rounded text-[12px] outline-none focus:border-primary/60 bg-transparent text-sidebar-foreground"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
