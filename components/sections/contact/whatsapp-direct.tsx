"use client";
import ContactField, { CONTACT_ROW_CLASS, useContactExamples } from "./contact-field";
import ContactLinks, { type PreviewContactSample } from "./contact-links";
import React from "react";
import { MessageCircle, Phone, Mail, MapPin, ArrowRight, ShieldCheck, Clock } from "lucide-react";
import type { ContactVariantProps } from "./types";
import { InlineText } from "../../templates/shared";
import DynamicLeadForm from "./lead-form";

// Neutral by default (works for restaurants, shops and services alike);
// a site can override it via contact.wa_message.
function defaultWaMessage(isEN: boolean): string {
  return isEN
    ? "Hello, I'd like to ask for more information."
    : "Halo, saya ingin bertanya dan mendapatkan informasi lebih lanjut.";
}

function formatWhatsAppUrl(phone?: string, message?: string): string {
  if (!phone) return "#";
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const normalized = cleanPhone.startsWith("0") ? "62" + cleanPhone.slice(1) : cleanPhone;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message ?? "")}`;
}

export default function WhatsAppDirect({
  contact: c,
  onSubmitLead,
  leadSubmitting,
  leadSuccess,
  leadError,
  onUpdateField,
  isEditorMode,
  isSelected,
  collapseSheetForInlineEdit,
  onEditingStateChange,
  language = "id", footer, linkSuggestions,
}: ContactVariantProps) {
  const examples = useContactExamples(isEditorMode);
  const isEN = language === "en";
  const showPhoneRow = Boolean(c.phone?.trim()) || examples;
  const hasEmail = Boolean(c.email && c.email.trim()) || examples;
  const hasAddress = Boolean(c.address && c.address.trim()) || isEditorMode;
  const hasLeadForm = Boolean(c.show_lead_form && onSubmitLead);
  const showWhatsappCard = c.show_whatsapp_card !== false;
  const waMessage = ((c as unknown as { wa_message?: string }).wa_message || "").trim() || defaultWaMessage(isEN);
  const waUrl = formatWhatsAppUrl(c.phone, waMessage);

  // Nomor muncul di baris info bila kartu WhatsApp mati; saat mengedit selalu, agar bisa diubah lagi.
  const showPhoneInStrip = showPhoneRow && (!showWhatsappCard || examples);
  const infoStrip = (hasAddress || hasEmail || showPhoneInStrip) && (
              <div
                className="w-full p-4 rounded-xl flex flex-wrap items-center justify-center gap-6 text-xs"
                style={{
                  background: "var(--dt-surface)",
                  border: "1px solid color-mix(in srgb, var(--dt-primary) 10%, transparent)",
                  color: "var(--dt-text-muted)",
                }}
              >
                {showPhoneInStrip && (
                  <div className={`flex items-center gap-2 ${CONTACT_ROW_CLASS}`}>
                    <Phone className="w-3.5 h-3.5 text-primary" />
                    <span><ContactField field="phone" language={language} value={c.phone} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
                  </div>
                )}
                {hasEmail && (
                  <div className={`flex items-center gap-2 ${CONTACT_ROW_CLASS}`}>
                    <Mail className="w-3.5 h-3.5 text-primary" />
                    <span><ContactField field="email" language={language} value={c.email} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
                  </div>
                )}
                {hasAddress && (
                  <div className={`flex items-center gap-2 ${CONTACT_ROW_CLASS}`}>
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    <span><InlineText section="contact" fieldKey="address" value={c.address ?? ""} placeholder={isEN ? "Add address / location..." : "Tambah alamat bisnis..."} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" multiline collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} /></span>
                  </div>
                )}
              </div>
            );

  return (
    <section
      id="contact"
      style={{
        padding: "var(--dt-spacing) 1.5rem",
        background: `linear-gradient(180deg, color-mix(in srgb, var(--dt-primary) 6%, var(--dt-bg)) 0%, color-mix(in srgb, var(--dt-surface) 90%, var(--dt-bg)) 100%)`,
        borderTop: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)",
      }}
    >
      <div style={{ maxWidth: "68rem", margin: "0 auto" }}>
        {/* Header */}
        <div className="text-center mb-10 flex flex-col items-center">
          <div className="mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/20">
              <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse" />
              <InlineText
                section="contact"
                fieldKey="eyebrow"
                value={c.eyebrow || (isEN ? "Fast Response via WhatsApp" : "Respon Cepat via WhatsApp")}
                placeholder={isEN ? "Fast Response via WhatsApp" : "Respon Cepat via WhatsApp"}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                as="span"
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
              />
            </div>
          </div>

          <div className="w-full">
            <InlineText
              section="contact"
              fieldKey="title"
              value={c.title ?? ""}
              onUpdateField={onUpdateField}
              isEditorMode={isEditorMode}
              isSelected={isSelected}
              as="h2"
              multiline
              className="block"
              style={{
                fontFamily: "var(--dt-heading-font)",
                fontWeight: "var(--dt-heading-weight)" as any,
                fontSize: "clamp(1.5rem, 4.5cqw, 2.35rem)",
                color: "var(--dt-text)",
                margin: "0 0 0.75rem",
                display: "block",
              }}
              collapseSheetForInlineEdit={collapseSheetForInlineEdit}
              onEditingStateChange={onEditingStateChange}
            />
          </div>

          <InlineText
            section="contact"
            fieldKey="subtitle"
            value={c.subtitle ?? ""}
            onUpdateField={onUpdateField}
            isEditorMode={isEditorMode}
            isSelected={isSelected}
            as="p"
            multiline
            style={{
              color: "var(--dt-text-muted)",
              fontSize: "0.95rem",
              maxWidth: "34rem",
              margin: "0 auto",
              lineHeight: 1.6,
            } as any}
            collapseSheetForInlineEdit={collapseSheetForInlineEdit}
            onEditingStateChange={onEditingStateChange}
          />
            <ContactLinks links={footer?.social_links} sample={(c as { _preview_contact?: PreviewContactSample })._preview_contact} suggestions={linkSuggestions} onUpdateField={onUpdateField} isEditorMode={isEditorMode} onEditingStateChange={onEditingStateChange} language={language} center />
        </div>

        {/* Main Grid: WhatsApp Hero Card + Optional Secondary Form/Info */}
        <div className={`grid grid-cols-1 ${hasLeadForm && showWhatsappCard ? "lg:grid-cols-12" : ""} gap-6 items-stretch`}>
          {/* WhatsApp Direct Action Card */}
          {showWhatsappCard && (
          <div
            className={hasLeadForm ? "lg:col-span-7" : "w-full"}
            style={{
              background: "var(--dt-surface)",
              borderRadius: "var(--dt-radius-lg)",
              border: "1px solid color-mix(in srgb, var(--dt-primary) 18%, transparent)",
              padding: "2rem",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              overflow: "hidden",
              boxShadow: "0 12px 36px rgba(0,0,0,0.25)",
            }}
          >
            {/* Top green accent bar */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "3px", background: "#25D366" }} />

            <div className="space-y-6">
              {/* WhatsApp icon + header */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#25D366]/15 border border-[#25D366]/30 flex items-center justify-center text-[#25D366] shadow-[0_0_20px_rgba(37,211,102,0.2)]">
                  <MessageCircle className="w-7 h-7" />
                </div>
                <div>
                  <h3 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 700, color: "var(--dt-text)", fontSize: "1.2rem", margin: 0 }}>
                    <InlineText section="contact" fieldKey="whatsapp_card_title" value={c.whatsapp_card_title || "WhatsApp Official"} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs text-[#25D366]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]" />
                    <span className="font-semibold">{isEN ? "Online & Ready to Help" : "Online & Siap Membantu"}</span>
                  </div>
                </div>
              </div>

              {/* Chat snippet preview */}
              <div
                className="p-4 rounded-2xl space-y-1.5"
                style={{
                  background: "color-mix(in srgb, var(--dt-primary) 6%, var(--dt-surface))",
                  border: "1px solid color-mix(in srgb, var(--dt-primary) 15%, transparent)",
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]" />
                  <span
                    className="text-[10.5px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--dt-text-muted)" }}
                  >
                    {isEN ? "Default Inquiry Message:" : "Pesan Otomatis Siap Kirim:"}
                  </span>
                </div>
                <p
                  className="text-xs sm:text-[13px] italic leading-relaxed font-medium pl-3 border-l-2 border-[#25D366]/40"
                  style={{ color: "var(--dt-text)" }}
                >
                  &ldquo;{waMessage}&rdquo;
                </p>
              </div>

              {/* Trust badges */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2" style={{ color: "var(--dt-text)" }}>
                  <div className="w-6 h-6 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5 text-[#25D366]" />
                  </div>
                  <span className="font-semibold">{isEN ? "Quick Reply" : "Balasan Cepat"}</span>
                </div>
                <div className="flex items-center gap-2" style={{ color: "var(--dt-text)" }}>
                  <div className="w-6 h-6 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#25D366]" />
                  </div>
                  <span className="font-semibold">{isEN ? "100% Free Inquiry" : "Tanya Gratis"}</span>
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Action Button */}
            <div className="mt-8">
              {c.phone?.trim() || examples ? (
                <a
                  href={c.phone?.trim() ? waUrl : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl font-bold text-white text-sm transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_8px_24px_rgba(37,211,102,0.35)] cursor-pointer"
                  style={{ background: "#25D366" }}
                >
                  <MessageCircle className="w-5 h-5 fill-white text-transparent" />
                  <span>{isEN ? "Chat via WhatsApp Now" : "Hubungi via WhatsApp Sekarang"}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <div
                  className="text-center p-3.5 rounded-xl border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-2 leading-relaxed"
                  style={{
                    background: "color-mix(in srgb, #f59e0b 12%, var(--dt-surface))",
                    color: "color-mix(in srgb, #b45309 85%, var(--dt-text))",
                  }}
                >
                  <Phone className="w-4 h-4 shrink-0 text-amber-600 sdark:text-amber-400" />
                  <span>
                    {isEN
                      ? "Add phone number in Site Editor to activate WhatsApp button"
                      : "Masukkan nomor WhatsApp di Site Editor untuk mengaktifkan tombol ini"}
                  </span>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Secondary Details: Form or Direct Details */}
          {hasLeadForm ? (
            <div
              className={showWhatsappCard ? "lg:col-span-5" : "lg:col-span-12"}
              style={{
                background: "var(--dt-surface)",
                borderRadius: "var(--dt-radius-lg)",
                border: "1px solid color-mix(in srgb, var(--dt-primary) 12%, transparent)",
                padding: "2rem",
              }}
            >
              <h3 style={{ fontFamily: "var(--dt-heading-font)", fontWeight: 700, color: "var(--dt-text)", fontSize: "1.1rem", marginBottom: "1rem" }}>
                <InlineText section="contact" fieldKey="secondary_form_title" value={c.secondary_form_title ?? ""} onUpdateField={onUpdateField} isEditorMode={isEditorMode} isSelected={isSelected} as="span" collapseSheetForInlineEdit={collapseSheetForInlineEdit} onEditingStateChange={onEditingStateChange} />
              </h3>
              <DynamicLeadForm
                buttonText={c.button_text}
                onUpdateField={onUpdateField}
                isEditorMode={isEditorMode}
                isSelected={isSelected}
                collapseSheetForInlineEdit={collapseSheetForInlineEdit}
                onEditingStateChange={onEditingStateChange}
                onSubmit={onSubmitLead!}
                submitting={leadSubmitting}
                success={leadSuccess}
                error={leadError}
                language={language}
              />
            </div>
          ) : (
            infoStrip
          )}
          {hasLeadForm && infoStrip}
        </div>
      </div>
    </section>
  );
}
