"use client";

import React, { useState } from "react";
import { Phone, MapPin, ChevronDown, ChevronUp, Trophy } from "lucide-react";
import { Button, Input, Textarea, Label, Badge, Dialog } from "webjoz-ui";
import { parseEmail, parseWhatsapp } from "./helpers";
import { useI18n } from "@/lib/i18n/context";

interface BusinessDetailsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  chat: {
    whatsapp: string;
    email?: string;
    serviceArea: string;
    businessName: string;
    businessType: string;
    sellingPoints?: string[];
    tagline?: string;
    proof?: string;
  };
  onSave: (whatsapp: string, serviceArea: string, extra?: { sellingPoints?: string[]; tagline?: string; proof?: string; email?: string }) => void;
}

/** Selalu 3 slot keunggulan, meski yang tersimpan lebih sedikit. */
const padPoints = (pts?: string[]): string[] => {
  const base = (pts ?? []).slice(0, 3);
  while (base.length < 3) base.push("");
  return base;
};

export function BusinessDetailsSheet({
  isOpen,
  onClose,
  chat,
  onSave,
}: BusinessDetailsSheetProps) {
  const { t } = useI18n();
  const [waDraft, setWaDraft] = useState(chat.whatsapp || "");
  const [emailDraft, setEmailDraft] = useState(chat.email || "");
  const [emailTouched, setEmailTouched] = useState(false);
  const [areaDraft, setAreaDraft] = useState(chat.serviceArea || "");
  const [taglineDraft, setTaglineDraft] = useState(chat.tagline || "");
  const [proofDraft, setProofDraft] = useState(chat.proof || "");
  const [sellingPointsDraft, setSellingPointsDraft] = useState<string[]>(padPoints(chat.sellingPoints));
  const [extraOpen, setExtraOpen] = useState(false);
  const [waTouched, setWaTouched] = useState(false);

  const waParsed = parseWhatsapp(waDraft);
  const waInvalid = waParsed === null;
  const showWaError = waInvalid && waTouched;
  const emailParsed = parseEmail(emailDraft);
  const emailInvalid = emailParsed === null;
  const showEmailError = emailInvalid && emailTouched;

  React.useEffect(() => {
    if (isOpen) {
      setWaDraft(chat.whatsapp || "");
      setEmailDraft(chat.email || "");
      setEmailTouched(false);
      setAreaDraft(chat.serviceArea || "");
      setTaglineDraft(chat.tagline || "");
      setProofDraft(chat.proof || "");
      setSellingPointsDraft(padPoints(chat.sellingPoints));
      setWaTouched(false);
    }
  }, [isOpen, chat.whatsapp, chat.email, chat.serviceArea, chat.tagline, chat.proof, chat.sellingPoints]);

  const isUnchanged =
    waDraft === (chat.whatsapp || "") &&
    emailDraft === (chat.email || "") &&
    areaDraft === (chat.serviceArea || "") &&
    taglineDraft === (chat.tagline || "") &&
    proofDraft === (chat.proof || "") &&
    JSON.stringify(sellingPointsDraft) === JSON.stringify(padPoints(chat.sellingPoints));

  const handleSave = () => {
    if (waInvalid || emailInvalid) {
      setWaTouched(true);
      setEmailTouched(true);
      return;
    }
    const cleanPoints = sellingPointsDraft.map((s) => s.trim()).filter(Boolean);
    // Kirim nilai eksplisit (termasuk kosong) agar user bisa menghapus data yang sudah tersimpan.
    onSave(waParsed ?? "", areaDraft.trim(), {
      sellingPoints: cleanPoints,
      tagline: taglineDraft.trim(),
      proof: proofDraft.trim(),
      email: emailParsed ?? "",
    });
  };

  const hasExtraData = !!(chat.tagline || chat.proof || chat.sellingPoints?.some(Boolean));

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className="sm:max-w-md"
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
            <Phone className="h-4 w-4" />
          </div>
          <span>{t("dashboard.wizard.businessDetailsTitle", "Detail Bisnis")}</span>
        </div>
      }
      footer={
        <div className="flex w-full flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("dashboard.wizard.btnLater", "Nanti saja")}
          </Button>
          <Button type="button" disabled={isUnchanged} onClick={handleSave}>
            {t("dashboard.wizard.btnSave", "Simpan")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t("dashboard.wizard.businessDetailsSubtitle", "Dua data ini langsung dipakai AI untuk isi tombol kontak dan bikin copy yang lebih relevan.")}
        </p>

        {/* Status chips */}
        <div className="flex gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full border bg-muted/40 text-muted-foreground border-border">
            <Phone className="w-3 h-3" />
            {waDraft && !waInvalid ? t("dashboard.wizard.waSaved", "WA tersimpan") : t("dashboard.wizard.waEmpty", "WA belum diisi")}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full border bg-muted/40 text-muted-foreground border-border">
            <MapPin className="w-3 h-3" />
            {areaDraft ? areaDraft : t("dashboard.wizard.areaEmpty", "Area belum diisi")}
          </span>
        </div>

        {/* Core fields */}
        <div className="space-y-3">
          <div>
            <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              {t("dashboard.wizard.labelWhatsapp", "Nomor WhatsApp")}
            </Label>
            <Input
              type="tel"
              value={waDraft}
              onChange={(e) => setWaDraft(e.target.value)}
              onBlur={() => setWaTouched(true)}
              aria-invalid={showWaError}
              placeholder={t("dashboard.wizard.placeholderPhone", "cth. +6281234567890 atau 081234567890")}
            />
            {showWaError ? (
              <p className="text-[10px] text-destructive mt-1">
                {t("dashboard.wizard.waInvalid", "Nomor WhatsApp tidak valid. Contoh: 081234567890 atau +6281234567890")}
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground mt-1">
                {t("dashboard.wizard.waHint", "Langsung jadi tombol chat di hero & footer")}
              </p>
            )}
          </div>
          <div>
            <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              {t("dashboard.wizard.labelEmail", "Email (opsional)")}
            </Label>
            <Input
              type="email"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              onBlur={() => setEmailTouched(true)}
              aria-invalid={showEmailError}
              placeholder={t("dashboard.wizard.placeholderEmail", "cth. nama@domain.com")}
            />
            {showEmailError ? (
              <p className="text-[10px] text-destructive mt-1">
                {t("dashboard.wizard.emailInvalid", "Email tidak valid. Contoh: nama@domain.com")}
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground mt-1">
                {t("dashboard.wizard.emailHint", "Tampil di bagian kontak website")}
              </p>
            )}
          </div>
          <div>
            <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              {t("dashboard.wizard.labelServiceArea", "Wilayah Layanan")}
            </Label>
            <Input
              type="text"
              value={areaDraft}
              onChange={(e) => setAreaDraft(e.target.value)}
              placeholder={t("dashboard.wizard.placeholderArea", "cth. Jogja, Jabodetabek, seluruh Indonesia")}
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              {t("dashboard.wizard.serviceAreaHint", "AI pakai ini untuk nulis copy yang lebih relevan")}
            </p>
          </div>
        </div>

        {/* Collapsible: Keunggulan & Bukti */}
        <div className="rounded-xl border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setExtraOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-muted/30 hover:bg-muted/60 transition-colors text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Trophy className="w-3.5 h-3.5 text-muted-foreground" />
              {t("dashboard.wizard.businessExtraTitle", "Keunggulan & Bukti")}
              {hasExtraData && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                  {t("dashboard.wizard.filled", "Terisi")}
                </Badge>
              )}
            </span>
            {extraOpen
              ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" />
              : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
          </button>
          {extraOpen && (
            <div className="px-3 py-3 space-y-3">
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                {t("dashboard.wizard.businessExtraHint", "Data ini membantu AI menulis tagline, deskripsi, dan copy yang makin tepat sasaran.")}
              </p>
              <div>
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  {t("dashboard.wizard.labelTagline", "Tagline / Slogan")}
                </Label>
                <Input
                  type="text"
                  value={taglineDraft}
                  onChange={(e) => setTaglineDraft(e.target.value)}
                  placeholder={t("dashboard.wizard.placeholderTagline", "cth. Solusi terdekat untuk masalah Anda")}
                />
              </div>
              <div>
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  {t("dashboard.wizard.labelSellingPoints", "3 Keunggulan Utama")}
                </Label>
                <div className="space-y-2">
                {sellingPointsDraft.map((sp, i) => (
                  <Input
                    key={i}
                    type="text"
                    value={sp}
                    onChange={(e) => {
                      const next = [...sellingPointsDraft];
                      next[i] = e.target.value;
                      setSellingPointsDraft(next);
                    }}
                    placeholder={t("dashboard.wizard.placeholderSellingPoint", "Keunggulan {n}", { n: String(i + 1) })}
                  />
                ))}
              </div>
              </div>
              <div>
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  {t("dashboard.wizard.labelProof", "Bukti / Pencapaian")}
                </Label>
                <Textarea
                  value={proofDraft}
                  onChange={(e) => setProofDraft(e.target.value)}
                  rows={2}
                  placeholder={t("dashboard.wizard.placeholderProof", "cth. Sudah dipercaya 500+ pelanggan, rating 4.9/5")}
                  className="resize-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
