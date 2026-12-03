"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  Input,
  Textarea,
  Badge,
  CustomSelect,
  Dialog,
  
  SectionTitle,
  SkeletonBlock,
  EmptyState,
} from "webjoz-ui";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  Send,
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Copy,
  Check,
  AlertTriangle,
  Code,
  Maximize2,
} from "lucide-react";
import {
  fetchEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  fetchTemplateKeys,
  previewEmailTemplate,
  testSendEmailTemplate,
  type EmailTemplate,
  type TemplateKeys,
} from "@/lib/api/email-templates";

const LANGUAGES = [
  { value: "id", label: "Bahasa Indonesia" },
  { value: "en", label: "English" },
];

const DEFAULT_VARIABLES: Record<string, string[]> = {
  registration_invitation: ["fromName", "link", "role"],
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

export default function AdminEmailTemplatesPage() {
  const token = useAuthToken();
  const { pushToast } = useToast();
  const { t, locale } = useI18n();
  const isEN = locale === "en";
  const { hasPermission, loading: permLoading } = usePermissions();

  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<{ subject: string; body_html: string; body_text: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [templateKeys, setTemplateKeys] = useState<TemplateKeys>({});

  const formState = {
    key: "",
    name: "",
    subject: "",
    body_html: "",
    body_text: "",
    language: "id" as "id" | "en",
    variables: "",
    is_active: true,
    description: "",
  };
  const [form, setForm] = useState(formState);
  const [saving, setSaving] = useState(false);

  const limit = 10;
  const canRead = hasPermission("email_template.read");
  const canCreate = hasPermission("email_template.create");
  const canUpdate = hasPermission("email_template.update");
  const canDelete = hasPermission("email_template.delete");

  const loadTemplates = useCallback(async () => {
    if (!token || !canRead) return;
    setLoading(true);
    try {
      const res = await fetchEmailTemplates(token, { page, limit, search, language: languageFilter });
      const payload = (res as any).data;
      setTemplates(payload?.data || payload || []);
      setTotal((payload?.meta?.total as number) || 0);
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to load templates" : "Gagal memuat template"), "error");
    } finally {
      setLoading(false);
    }
  }, [token, canRead, page, limit, search, languageFilter, pushToast, isEN]);

  const loadKeys = useCallback(async () => {
    if (!token || !canRead) return;
    try {
      const res = await fetchTemplateKeys(token);
      setTemplateKeys(res.data || {});
    } catch {
      // ignore
    }
  }, [token, canRead]);

  useEffect(() => {
    if (token && !permLoading && canRead) {
      loadTemplates();
      loadKeys();
    }
  }, [loadTemplates, loadKeys, token, permLoading, canRead]);

  const resetForm = () => setForm({ ...formState });

  const handleNew = () => {
    resetForm();
    setIsEditing(false);
    setDialogOpen(true);
  };

  const handleEdit = (t: EmailTemplate) => {
    setForm({
      key: t.key,
      name: t.name,
      subject: t.subject,
      body_html: t.body_html,
      body_text: t.body_text,
      language: t.language as "id" | "en",
      variables: t.variables,
      is_active: t.is_active,
      description: t.description,
    });
    setSelectedTemplate(t);
    setIsEditing(true);
    setDialogOpen(true);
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

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    try {
      if (isEditing && selectedTemplate) {
        await updateEmailTemplate(token, selectedTemplate.id, form);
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

  const handlePreview = async (t: EmailTemplate) => {
    setPreviewLoading(true);
    try {
      const vars = DEFAULT_VARIABLES[t.key] || [];
      const sampleData: Record<string, unknown> = {};
      vars.forEach(v => { sampleData[v] = `{{${v}}}`; });
      const res = await previewEmailTemplate(token!, t.key, t.language, sampleData);
      setPreviewData(res.data);
      setPreviewOpen(true);
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to preview" : "Gagal pratinjau"), "error");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleTestSend = async (t: EmailTemplate) => {
    const email = prompt(isEN ? "Enter test email address:" : "Masukkan email test:");
    if (!email) return;
    try {
      const vars = DEFAULT_VARIABLES[t.key] || [];
      const sampleData: Record<string, unknown> = {};
      vars.forEach(v => { sampleData[v] = `{{${v}}}`; });
      await testSendEmailTemplate(token!, t.key, t.language, email, sampleData);
      pushToast(isEN ? "Test email sent" : "Email test terkirim", "success");
    } catch (err: any) {
      pushToast(err.message || (isEN ? "Failed to send test" : "Gagal kirim test"), "error");
    }
  };

  const getVariables = (key: string) => DEFAULT_VARIABLES[key] || [];

  if (!permLoading && !canRead) {
    return (
      <div className="space-y-6">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-8 text-center">
            <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <h3 className="text-lg font-semibold">Access Denied</h3>
            <p className="text-muted-foreground mt-1">
              {isEN ? "You don't have permission to manage email templates." : "Anda tidak memiliki izin untuk mengelola template email."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-border/60 flex flex-wrap items-center justify-between gap-4">
          <SectionTitle
            eyebrow={String(total)}
            title={isEN ? "Email Templates" : "Template Email"}
          />
          {canCreate && (
            <Button onClick={handleNew}><Plus className="h-4 w-4 mr-2" />{isEN ? "New Template" : "Template Baru"}</Button>
          )}
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={isEN ? "Search by key, name, subject..." : "Cari key, nama, subject..."}
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-10"
              />
            </div>
            <CustomSelect
              value={languageFilter}
              onChange={v => { setLanguageFilter(v); setPage(1); }}
              options={[{ value: "", label: isEN ? "All Languages" : "Semua Bahasa" }, ...LANGUAGES]}
              className="w-48"
            />
          </div>

          {loading ? (
            <div className="grid gap-3">
              <SkeletonBlock className="h-20" />
              <SkeletonBlock className="h-20" />
              <SkeletonBlock className="h-20" />
            </div>
          ) : templates.length === 0 ? (
            <EmptyState text={isEN ? "No email templates found" : "Tidak ada template email"} />
          ) : (
            <>
              <div className="grid gap-3">
                {templates.map(t => (
                  <Card key={t.id} className="border-border/70">
                    <CardContent className="py-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-lg truncate">{t.name}</span>
                            <Badge variant={t.is_active ? "default" : "secondary"}>{t.is_active ? (isEN ? "Active" : "Aktif") : (isEN ? "Inactive" : "Nonaktif")}</Badge>
                            <Badge variant="outline">{t.language.toUpperCase()}</Badge>
                            <span className="text-xs text-muted-foreground font-mono">{t.key}</span>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground truncate">{t.subject}</p>
                          {t.description && <p className="mt-1 text-xs text-muted-foreground/70">{t.description}</p>}
                          <div className="mt-2 flex flex-wrap gap-1 text-xs">
                            {getVariables(t.key).map(v => (
                              <Badge key={v} variant="outline" className="text-xs h-5 px-2">{v}</Badge>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button variant="ghost" size="sm" onClick={() => handlePreview(t)} disabled={previewLoading}>
                            <Eye className="h-4 w-4" /> {isEN ? "Preview" : "Pratinjau"}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleTestSend(t)}>
                            <Send className="h-4 w-4" /> {isEN ? "Test Send" : "Kirim Test"}
                          </Button>
                          {canUpdate && (
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(t)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(t.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {total > limit && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {isEN ? "Page" : "Halaman"} {page} {isEN ? "of" : "dari"} Math.ceil(total / limit)
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(Math.ceil(total / limit), p + 1))} disabled={page >= Math.ceil(total / limit)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title={isEditing ? (isEN ? "Edit Template" : "Edit Template") : (isEN ? "New Email Template" : "Template Email Baru")} size="xl">
          <div className="grid gap-4 py-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="key" className="text-sm font-medium">{isEN ? "Template Key" : "Key Template"}</label>
                <Input
                  id="key"
                  value={form.key}
                  onChange={e => setForm(f => ({ ...f, key: e.target.value.toLowerCase().trim() }))}
                  placeholder={isEN ? "e.g. registration_invitation" : "mis. registration_invitation"}
                  disabled={isEditing}
                />
                <p className="text-xs text-muted-foreground">{isEN ? "Unique identifier, cannot be changed after creation" : "Identifier unik, tidak bisa diubah setelah dibuat"}</p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="language" className="text-sm font-medium">{isEN ? "Language" : "Bahasa"}</label>
                <CustomSelect
                  id="language"
                  value={form.language}
                  onChange={v => setForm(f => ({ ...f, language: v as "id" | "en" }))}
                  options={LANGUAGES}
                  disabled={isEditing}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium">{isEN ? "Template Name" : "Nama Template"}</label>
              <Input
                id="name"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder={isEN ? "Human readable name" : "Nama yang mudah dibaca"}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="subject" className="text-sm font-medium">{isEN ? "Subject Line" : "Subject Email"}</label>
              <Input
                id="subject"
                value={form.subject}
                onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                placeholder={isEN ? "Email subject (supports {{variables}})" : "Subject email (dukung {{variabel}})"}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="variables" className="text-sm font-medium">{isEN ? "Variables (JSON Array)" : "Variabel (Array JSON)"}</label>
              <Textarea
                id="variables"
                value={form.variables}
                onChange={e => setForm(f => ({ ...f, variables: e.target.value }))}
                placeholder='["fromName", "link", "role"]'
                rows={2}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">{isEN ? "Available variables for this template key" : "Variabel yang tersedia untuk key ini"}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="body_html" className="text-sm font-medium">{isEN ? "HTML Body" : "Body HTML"}</label>
              <Textarea
                id="body_html"
                value={form.body_html}
                onChange={e => setForm(f => ({ ...f, body_html: e.target.value }))}
                rows={12}
                className="font-mono text-sm"
                placeholder={isEN ? "HTML email template with {{variables}}" : "Template HTML email dengan {{variabel}}"}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="body_text" className="text-sm font-medium">{isEN ? "Plain Text Body (optional)" : "Body Plain Text (opsional)"}</label>
              <Textarea
                id="body_text"
                value={form.body_text}
                onChange={e => setForm(f => ({ ...f, body_text: e.target.value }))}
                rows={6}
                className="font-mono text-sm"
                placeholder={isEN ? "Plain text fallback" : "Fallback plain text"}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="description" className="text-sm font-medium">{isEN ? "Description" : "Deskripsi"}</label>
              <Textarea
                id="description"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                placeholder={isEN ? "Internal description" : "Deskripsi internal"}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={form.is_active}
                onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="is_active" className="text-sm font-medium cursor-pointer">{isEN ? "Active" : "Aktif"}</label>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{isEN ? "Cancel" : "Batal"}</Button>
            <Button onClick={handleSave} disabled={saving || !form.key || !form.name || !form.subject || !form.body_html}>
              {saving ? (isEN ? "Saving..." : "Menyimpan...") : (isEN ? "Save" : "Simpan")}
            </Button>
          </div>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen} title={isEN ? "Email Preview" : "Pratinjau Email"} size="lg">
          <div className="py-4">
            {previewData ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">{isEN ? "Subject" : "Subject"}</label>
                  <Input value={previewData.subject} readOnly />
                </div>
                <div>
                  <label className="text-sm font-medium">{isEN ? "HTML Preview" : "Pratinjau HTML"}</label>
                  <div className="border rounded-lg p-4 mt-2 max-h-[50vh] overflow-auto bg-white dark:bg-gray-900">
                    <div dangerouslySetInnerHTML={{ __html: previewData.body_html }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                <p className="mt-2 text-muted-foreground">{isEN ? "Loading preview..." : "Memuat pratinjau..."}</p>
              </div>
            )}
          </div>
      </Dialog>
    </div>
  );
}
