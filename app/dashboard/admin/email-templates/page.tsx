"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useAuthToken } from "@/lib/auth-store";
import { useToast } from "@/components/toast-provider";
import { useI18n } from "@/lib/i18n/context";
import { usePermissions } from "@/hooks/use-permissions";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  FormField,
  Input,
  Textarea,
  CustomSelect,
} from "webjoz-ui";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Mail,
  Loader2,
  AlertTriangle,
  Search,
} from "lucide-react";
import {
  fetchEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  previewEmailTemplate,
  type EmailTemplate,
} from "@/lib/api/email-templates";

const LANGUAGES = [
  { value: "id", label: "Bahasa Indonesia" },
  { value: "en", label: "English" },
];

const DEFAULT_VARIABLES: Record<string, string[]> = {
  registration_invitation: ["fromName", "link", "role", "toEmail"],
  team_invitation: ["fromName", "link"],
  verification: ["fromName", "code", "expiresIn"],
  password_reset: ["fromName", "link", "expiresIn"],
  otp: ["fromName", "code", "expiresIn"],
  magic_link: ["fromName", "link", "expiresIn"],
  referral_invite: ["fromName", "link", "referralCode"],
  invoice: ["fromName", "invoiceId", "amount", "currency", "status", "dueDate"],
  subscription_expired: ["fromName", "tenantName", "unsubscribeURL"],
  subscription_reminder: ["fromName", "tenantName", "daysLeft", "unsubscribeURL"],
  admin_alert: ["subject", "message"],
};

type TemplateForm = {
  key: string;
  name: string;
  subject: string;
  body_html: string;
  body_text: string;
  language: "id" | "en";
  variables: string;
  is_active: boolean;
  description: string;
};

const emptyForm: TemplateForm = {
  key: "",
  name: "",
  subject: "",
  body_html: "",
  body_text: "",
  language: "id",
  variables: "[]",
  is_active: true,
  description: "",
};

export default function AdminEmailTemplatesPage() {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { locale } = useI18n();
  const isEN = locale === "en";
  const { hasPermission, loading: permLoading, role } = usePermissions();

  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<{ subject: string; body_html: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [htmlMode, setHtmlMode] = useState<"code" | "preview">("code");

  const limit = 20;
  const canRead = hasPermission("email_template.read") || role === "superadmin" || role === "admin";
  const canCreate = hasPermission("email_template.create") || role === "superadmin" || role === "admin";
  const canUpdate = hasPermission("email_template.update") || role === "superadmin" || role === "admin";
  const canDelete = hasPermission("email_template.delete") || role === "superadmin" || role === "admin";

  const loadTemplates = useCallback(async () => {
    if (!token || !canRead) return;
    setLoading(true);
    try {
      const res = await fetchEmailTemplates(token, { page, limit, search, language: languageFilter || undefined });
      const payload = (res as any).data;
      setTemplates(payload?.data || payload || []);
      setTotal((payload?.meta?.total as number) || 0);
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to load templates" : "Gagal memuat template"), "error");
    } finally {
      setLoading(false);
    }
  }, [token, canRead, page, limit, search, languageFilter, pushToast, isEN]);

  useEffect(() => {
    if (token && !permLoading && canRead) loadTemplates();
  }, [token, permLoading, canRead, loadTemplates]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setHtmlMode("code");
    setDialogOpen(true);
  };

  const openEdit = (t: EmailTemplate) => {
    setEditingId(t.id);
    setForm({
      key: t.key,
      name: t.name,
      subject: t.subject,
      body_html: t.body_html,
      body_text: t.body_text || "",
      language: (t.language as "id" | "en") || "id",
      variables: t.variables || "[]",
      is_active: t.is_active,
      description: t.description || "",
    });
    setHtmlMode("code");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateEmailTemplate(token, editingId, {
          name: form.name,
          subject: form.subject,
          body_html: form.body_html,
          body_text: form.body_text,
          variables: form.variables,
          is_active: form.is_active,
          description: form.description,
        });
        pushToast(isEN ? "Template updated" : "Template diperbarui", "success");
      } else {
        await createEmailTemplate(token, form);
        pushToast(isEN ? "Template created" : "Template dibuat", "success");
      }
      setDialogOpen(false);
      loadTemplates();
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to save" : "Gagal menyimpan"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    if (!confirm(isEN ? "Delete this template?" : "Hapus template ini?")) return;
    try {
      await deleteEmailTemplate(token, id);
      pushToast(isEN ? "Template deleted" : "Template dihapus", "success");
      loadTemplates();
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to delete" : "Gagal menghapus"), "error");
    }
  };

  const handlePreview = async (t: EmailTemplate) => {
    if (!token) return;
    setPreviewLoading(true);
    setPreviewOpen(true);
    setPreviewData(null);
    try {
      const vars = DEFAULT_VARIABLES[t.key] || [];
      const sampleData: Record<string, unknown> = {
        fromName: "Webjoz",
        link: "https://www.webjoz.com/register-invitations/sample-token",
        role: "sales",
        toEmail: "user@example.com",
      };
      vars.forEach(v => { if (!(v in sampleData)) sampleData[v] = `{{${v}}}`; });
      const res = await previewEmailTemplate(token, t.key, t.language, sampleData);
      const data = (res as any).data || res;
      setPreviewData({ subject: data.subject, body_html: data.body_html });
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to preview" : "Gagal pratinjau"), "error");
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  if (permLoading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
  }

  if (!canRead) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-muted-foreground gap-4">
        <Mail className="size-12 opacity-40" />
        <p className="text-sm">{isEN ? "You don't have permission to manage email templates." : "Anda tidak memiliki izin untuk mengelola template email."}</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-3">
            <Mail className="size-5 text-primary" />
            {isEN ? "Email Templates" : "Template Email"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isEN ? "Manage transactional email templates and content." : "Kelola template dan konten email transaksional."}
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate} className="gap-2 self-start sm:self-auto">
            <Plus className="size-4" />
            {isEN ? "New Template" : "Template Baru"}
          </Button>
        )}
      </div>

      <Card className="border-border/40 shadow-sm">
        <CardHeader className="border-b border-border/20 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-lg font-bold tracking-tight flex items-center gap-3">
              <Mail className="size-5 text-primary" />
              {isEN ? "All Templates" : "Semua Template"}
              <span className="text-xs font-normal text-muted-foreground">({total})</span>
            </CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder={isEN ? "Search..." : "Cari..."}
                  className="pl-8 w-48"
                />
              </div>
              <div className="w-40">
                <CustomSelect
                  value={languageFilter}
                  onChange={(v) => { setLanguageFilter(v); setPage(1); }}
                  options={[{ value: "", label: isEN ? "All languages" : "Semua bahasa" }, ...LANGUAGES]}
                  size="default"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
              <Mail className="size-10 opacity-30" />
              <p className="text-sm">{isEN ? "No email templates yet." : "Belum ada template email."}</p>
              {canCreate && <Button variant="outline" size="sm" onClick={openCreate}>{isEN ? "Create first template" : "Buat template pertama"}</Button>}
            </div>
          ) : (
            <>
              <div className="divide-y divide-border/10">
                {templates.map((t) => (
                  <div key={t.id} className="flex flex-col sm:flex-row sm:items-start gap-3 px-6 py-4 hover:bg-muted/30 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm">{t.name}</h3>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${t.is_active ? "border-green-500/30 text-green-600" : "border-red-500/30 text-red-500"}`}>
                          {t.is_active ? (isEN ? "Active" : "Aktif") : (isEN ? "Inactive" : "Nonaktif")}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-border/40 px-2 py-0.5 text-[10px] font-medium uppercase">{t.language}</span>
                        <span className="text-[11px] text-muted-foreground font-mono">{t.key}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 truncate">{t.subject}</p>
                      {t.description && <p className="text-xs text-muted-foreground/70 mt-0.5 line-clamp-1">{t.description}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" className="gap-1.5 h-8 px-2.5 text-xs" onClick={() => handlePreview(t)} disabled={previewLoading}>
                        <Eye className="size-3.5" /> {isEN ? "Preview" : "Pratinjau"}
                      </Button>
                      {canUpdate && (
                        <Button variant="ghost" size="sm" className="gap-1.5 h-8 px-2.5 text-xs" onClick={() => openEdit(t)}>
                          <Pencil className="size-3.5" /> {isEN ? "Edit" : "Edit"}
                        </Button>
                      )}
                      {canDelete && (
                        <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => handleDelete(t.id)}>
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-3 border-t border-border/20 text-sm">
                  <span className="text-muted-foreground">{isEN ? `Page ${page} of ${totalPages}` : `Halaman ${page} dari ${totalPages}`}</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>{isEN ? "Prev" : "Sebelumnya"}</Button>
                    <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>{isEN ? "Next" : "Berikutnya"}</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title={editingId ? (isEN ? "Edit Email Template" : "Edit Template Email") : (isEN ? "New Email Template" : "Template Email Baru")} size="xl">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={isEN ? "Template Key" : "Key Template"} required>
              <Input value={form.key} onChange={(e) => setForm(f => ({ ...f, key: e.target.value.toLowerCase().trim() }))} placeholder="registration_invitation" disabled={!!editingId} />
            </FormField>
            <FormField label={isEN ? "Language" : "Bahasa"}>
              <CustomSelect value={form.language} onChange={(v) => setForm(f => ({ ...f, language: v as "id" | "en" }))} options={LANGUAGES} size="default" disabled={!!editingId} />
            </FormField>
          </div>
          <FormField label={isEN ? "Name" : "Nama"} required>
            <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder={isEN ? "Template name" : "Nama template"} />
          </FormField>
          <FormField label={isEN ? "Subject" : "Subject"} required>
            <Input value={form.subject} onChange={(e) => setForm(f => ({ ...f, subject: e.target.value }))} placeholder={isEN ? "Email subject (supports {{.variable}})" : "Subject email (dukung {{.variabel}})"} />
          </FormField>
          <FormField label={isEN ? "Variables (JSON array)" : "Variabel (array JSON)"}>
            <Textarea value={form.variables} onChange={(e) => setForm(f => ({ ...f, variables: e.target.value }))} rows={2} className="font-mono text-xs" placeholder='["fromName","link","role","toEmail"]' />
          </FormField>
          <FormField label={isEN ? "HTML Body" : "Body HTML"} required>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Button type="button" variant={htmlMode === "code" ? "default" : "outline"} size="sm" onClick={() => setHtmlMode("code")}>
                  {isEN ? "Code" : "Kode"}
                </Button>
                <Button type="button" variant={htmlMode === "preview" ? "default" : "outline"} size="sm" onClick={() => setHtmlMode("preview")}>
                  {isEN ? "Preview" : "Pratinjau"}
                </Button>
              </div>
              {htmlMode === "code" ? (
                <Textarea value={form.body_html} onChange={(e) => setForm(f => ({ ...f, body_html: e.target.value }))} rows={14} className="font-mono text-xs" placeholder="<html>..." />
              ) : (
                <div className="border rounded-lg overflow-hidden bg-white max-h-[420px] overflow-y-auto">
                  {form.body_html ? (
                    <div dangerouslySetInnerHTML={{ __html: form.body_html }} />
                  ) : (
                    <div className="p-6 text-sm text-muted-foreground text-center">{isEN ? "No HTML content" : "Belum ada konten HTML"}</div>
                  )}
                </div>
              )}
              <p className="text-xs text-muted-foreground">{isEN ? "Use Go template vars like {{.fromName}}, {{.link}}, {{.role}}." : "Gunakan variabel Go template seperti {{.fromName}}, {{.link}}, {{.role}}."}</p>
            </div>
          </FormField>
          <FormField label={isEN ? "Plain Text Body" : "Body Plain Text"}>
            <Textarea value={form.body_text} onChange={(e) => setForm(f => ({ ...f, body_text: e.target.value }))} rows={6} className="font-mono text-xs" />
          </FormField>
          <FormField label={isEN ? "Description" : "Deskripsi"}>
            <Textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm(f => ({ ...f, is_active: e.target.checked }))} className="h-4 w-4 rounded border-border" />
            {isEN ? "Active" : "Aktif"}
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-border/20">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{isEN ? "Cancel" : "Batal"}</Button>
            <Button onClick={handleSave} disabled={saving || !form.key || !form.name || !form.subject || !form.body_html}>
              {saving ? (isEN ? "Saving..." : "Menyimpan...") : editingId ? (isEN ? "Save Changes" : "Simpan Perubahan") : (isEN ? "Create" : "Buat")}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen} title={isEN ? "Email Preview" : "Pratinjau Email"} size="xl">
        <div className="space-y-3">
          {previewLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
          ) : previewData ? (
            <>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Subject</p>
                <p className="text-sm font-medium border rounded-md px-3 py-2 bg-muted/20">{previewData.subject}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">HTML</p>
                <div className="border rounded-lg overflow-hidden bg-white max-h-[55vh] overflow-y-auto">
                  <div dangerouslySetInnerHTML={{ __html: previewData.body_html }} />
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground py-8 text-center">{isEN ? "No preview" : "Tidak ada pratinjau"}</div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
