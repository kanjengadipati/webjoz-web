"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthToken } from "@/lib/auth-store";
import { useActiveTenant } from "@/lib/tenant-store";
import { request } from "@/lib/api/client";
import { Button, Input, Switch } from "webjoz-ui";
import { useToast } from "@/components/toast-provider";
import { SiteSubNav } from "@/components/site-sub-nav";
import FileUpload from "@/components/file-upload";
import { useI18n } from "@/lib/i18n/context";
import { decodeSiteId, encodeSiteId } from "@/lib/sqids";
import { isPaidPlan } from "@/lib/plan";
import { SidebarField, setSidebarAiRewrite } from "@/components/sidebar-field";
import { renderBlogHtml, toEditableMarkdown } from "@/lib/blog-content";
import {
  Loader2, Bold, Italic, Heading2, Heading3,
  Link as LinkIcon, Image, List, ListOrdered, Quote,
  Eye, Edit3, Lock, ArrowLeft, Save,
} from "lucide-react";

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  cover_image_url: string;
  seo_title: string;
  seo_description: string;
  noindex: boolean;
  status: string;
  published_at: string | null;
  created_at: string;
}

function ToolbarButton({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}

function wrapSelection(textarea: HTMLTextAreaElement, content: string, before: string, after: string): string {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = content.substring(start, end);
  return content.substring(0, start) + before + selected + after + content.substring(end);
}

function insertAtCursor(textarea: HTMLTextAreaElement, content: string, text: string): string {
  const start = textarea.selectionStart;
  return content.substring(0, start) + text + content.substring(start);
}

export default function EditBlogPostPage() {
  const { id, postId } = useParams();
  const router = useRouter();
  const { t, locale } = useI18n();
  const token = useAuthToken();
  const { activeTenantId, activeTenant } = useActiveTenant();
  const { pushToast } = useToast();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const siteId = decodeSiteId(id as string);
  const tenantHeaders = { "X-Tenant-ID": activeTenantId?.toString() ?? "" };
  const isPremium = isPaidPlan(activeTenant?.tenant?.plan);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [noindex, setNoindex] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!token || !activeTenantId || !postId) return;
    const fetchPost = async () => {
      try {
        const res = await request<BlogPost>(`/sites/${siteId}/blog-posts/${postId}`, { headers: tenantHeaders }, token);
        const p = res.data;
        if (p) {
          setPost(p);
          setTitle(p.title);
          setContent(toEditableMarkdown(p.content_html || ""));
          setExcerpt(p.excerpt || "");
          setCoverImageUrl(p.cover_image_url || "");
          setSeoTitle(p.seo_title || "");
          setSeoDescription(p.seo_description || "");
          setNoindex(p.noindex || false);
        }
      } catch (err: any) {
        pushToast(err.message || t("dashboard.sitesBlogPost.loadFailed"), "error");
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [siteId, postId, token, activeTenantId]);

  useEffect(() => {
    if (!token || !activeTenantId || !siteId) {
      setSidebarAiRewrite(null);
      return;
    }

    setSidebarAiRewrite(async (section: string, fieldKey: string, currentValue: string) => {
      try {
        const res = await request<any>(
          "/ai/regenerate-section",
          {
            method: "POST",
            headers: tenantHeaders,
            body: JSON.stringify({
              site_id: siteId,
              section: "blog",
              instructions: `Tulis ulang teks untuk field "${fieldKey}" artikel blog ini agar lebih menarik, ringkas, dan mengundang pembaca. Teks saat ini: "${currentValue}". Pertahankan relevansinya dengan topik.`,
              tenant_id: activeTenantId,
            }),
          },
          token
        );

        if (res.status !== "success") {
          throw new Error(res.message || "AI gagal memproses teks.");
        }

        const updated = res.data?.section !== undefined ? res.data.section : res.data;
        const result = updated?.[fieldKey] ?? updated?.excerpt ?? updated?.content;
        if (typeof result === "string" && result.trim()) {
          return result;
        }
        return currentValue;
      } catch (err: any) {
        throw err;
      }
    });

    return () => {
      setSidebarAiRewrite(null);
    };
  }, [token, activeTenantId, siteId, tenantHeaders]);

  const html = useMemo(() => renderBlogHtml(content), [content]);

  // Autosave: nomor revisi membedakan "sudah tersimpan" dari "diketik selagi menyimpan".
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const latest = useRef({ title, content, excerpt, cover_image_url: coverImageUrl, seo_title: seoTitle, seo_description: seoDescription, noindex });
  useEffect(() => {
    latest.current = { title, content, excerpt, cover_image_url: coverImageUrl, seo_title: seoTitle, seo_description: seoDescription, noindex };
  });

  const doSave = useCallback(() => {
    saveChain.current = saveChain.current.then(async () => {
      const rev = revision.current;
      const body = latest.current;
      if (rev === savedRevision.current || !body.title.trim()) return;
      setSaving(true);
      try {
        await request(`/sites/${siteId}/blog-posts/${postId}`, {
          method: "PUT",
          headers: { "X-Tenant-ID": activeTenantId?.toString() ?? "" },
          body: JSON.stringify(body),
        }, token ?? undefined);
        savedRevision.current = rev;
        setLastSaved(new Date());
        if (revision.current === rev) setDirty(false);
      } catch (err: any) {
        pushToast(err.message || t("dashboard.sitesBlogPost.saveFailed"), "error");
      } finally {
        setSaving(false);
      }
    });
    return saveChain.current;
  }, [siteId, postId, token, activeTenantId, pushToast, t]);

  const handleSave = () => void doSave();

  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => void doSave(), 3000);
    return () => clearTimeout(timer);
  }, [dirty, doSave, title, content, excerpt, coverImageUrl, seoTitle, seoDescription, noindex]);

  // Pindah halaman langsung menyimpan; menutup tab memunculkan peringatan.
  const saveRef = useRef(doSave);
  useEffect(() => {
    saveRef.current = doSave;
  }, [doSave]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (revision.current === savedRevision.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void saveRef.current();
    };
  }, []);

  const markDirty = () => {
    revision.current += 1;
    setDirty(true);
  };

  const uploadFile = async (file: File): Promise<string> => {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      throw new Error("Konfigurasi Cloudinary belum lengkap di env.");
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", uploadPreset);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error?.message || (locale === "en" ? "Failed to upload image to Cloudinary." : "Gagal mengupload gambar ke Cloudinary."));
      }
      const body = await res.json();
      if (!body.secure_url) throw new Error("Format respon Cloudinary tidak valid.");
      return body.secure_url;
    } finally {
      setUploading(false);
    }
  };

  const handleToolbarImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadFile(file);
      const ta = textareaRef.current;
      if (ta) {
        const newContent = insertAtCursor(ta, content, `![${file.name}](${url})`);
        setContent(newContent);
        markDirty();
      }
    } catch (err: any) {
      pushToast(err.message || (locale === "en" ? "Failed to upload image." : "Gagal mengupload gambar."), "error");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toolbar = () => {
    const fmt = (before: string, after = "") => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const newContent = wrapSelection(ta, content, before, after);
      setContent(newContent);
      markDirty();
      requestAnimationFrame(() => {
        ta.focus();
        const pos = start + before.length;
        ta.selectionStart = ta.selectionEnd = pos;
      });
    };

    const ins = (text: string) => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const newContent = insertAtCursor(ta, content, text);
      setContent(newContent);
      markDirty();
      requestAnimationFrame(() => {
        ta.focus();
        const pos = start + text.length;
        ta.selectionStart = ta.selectionEnd = pos;
      });
    };

    return (
      <div className="flex items-center gap-0.5">
        <ToolbarButton icon={Bold} label={t("dashboard.sitesBlogPost.bold")} onClick={() => fmt("**", "**")} />
        <ToolbarButton icon={Italic} label={t("dashboard.sitesBlogPost.italic")} onClick={() => fmt("*", "*")} />
        <span className="w-px h-5 bg-border mx-1" />
        <ToolbarButton icon={Heading2} label={t("dashboard.sitesBlogPost.heading2")} onClick={() => ins("## ")} />
        <ToolbarButton icon={Heading3} label={t("dashboard.sitesBlogPost.heading3")} onClick={() => ins("### ")} />
        <span className="w-px h-5 bg-border mx-1" />
        <ToolbarButton icon={List} label={t("dashboard.sitesBlogPost.bulletList")} onClick={() => ins("- ")} />
        <ToolbarButton icon={ListOrdered} label={t("dashboard.sitesBlogPost.orderedList")} onClick={() => ins("1. ")} />
        <ToolbarButton icon={Quote} label={t("dashboard.sitesBlogPost.blockquote")} onClick={() => ins("> ")} />
        <span className="w-px h-5 bg-border mx-1" />
        <ToolbarButton icon={LinkIcon} label={t("dashboard.sitesBlogPost.link")} onClick={() => fmt("[", "](url)")} />
        <ToolbarButton icon={Image} label={t("dashboard.sitesBlogPost.uploadImage")} onClick={() => fileInputRef.current?.click()} />
        {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-1" />}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80">
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex flex-col items-center justify-center h-80 gap-4">
        <p className="text-muted-foreground">{t("dashboard.sitesBlogPost.notFound")}</p>
        <Link href={`/dashboard/sites/${encodeSiteId(siteId)}/blog`} className="text-sm text-primary hover:underline">
          {t("dashboard.sitesBlogPost.back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SiteSubNav siteId={siteId} compact className="lg:hidden" />

      {/* Sticky top bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b -mx-6 px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/dashboard/sites/${encodeSiteId(siteId)}/blog`}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <Input
              value={title}
              onChange={e => { setTitle(e.target.value); markDirty(); }}
              placeholder={locale === "en" ? "Post title" : "Judul postingan"}
              className="text-lg font-bold border-0 bg-transparent px-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/40 truncate"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {post.status === "published" ? (
            <span className="flex items-center gap-1.5 text-[11px]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              <span className="text-emerald-400 font-medium">{t("dashboard.sitesBlogPost.published")}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Lock className="w-3 h-3" />
              {t("dashboard.sitesBlogPost.draft")}
            </span>
          )}

          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            {saving ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : dirty ? (
              <span className="text-amber-400">{t("dashboard.sitesBlogPost.unsaved")}</span>
            ) : lastSaved ? (
              <span className="text-emerald-400">{t("dashboard.sitesBlogPost.savedAt", undefined, { time: lastSaved.toLocaleTimeString(locale === "id" ? "id-ID" : "en-US", { hour: "2-digit", minute: "2-digit" }) })}</span>
            ) : null}
          </div>

          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={() => router.push(`/dashboard/sites/${encodeSiteId(siteId)}/blog`)}>
              {t("dashboard.sitesBlogPost.back")}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving || !title.trim()}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {t("dashboard.sitesBlogPost.save")}
            </Button>
          </div>
        </div>
      </div>

      {/* Main editor area: split pane */}
      <div className="flex gap-4 h-[calc(100vh-220px)] min-h-[500px]">
        {/* Left: Editor */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.sitesBlogPost.editor")}</span>
            </div>
          </div>
          <div className="flex items-center gap-0.5 border rounded-xl px-2 py-1.5 bg-muted/30 mb-2">
            {toolbar()}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleToolbarImage} />
          <textarea
            ref={textareaRef}
            value={content}
            onChange={e => { setContent(e.target.value); markDirty(); }}
            placeholder={locale === "en" ? "Write content in Markdown..." : "Tulis konten dalam Markdown..."}
            className="flex-1 w-full px-4 py-3 border rounded-xl text-sm outline-none focus:border-primary bg-background resize-none font-mono leading-relaxed"
          />
        </div>

        {/* Right: Preview */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("dashboard.sitesBlogPost.preview")}</span>
          </div>
          <div
            className="flex-1 border rounded-xl px-6 py-5 overflow-y-auto bg-card prose prose-sm prose-headings:font-bold prose-a:text-primary prose-img:rounded-xl prose-img:max-h-80 prose-img:object-cover max-w-none"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>

      {/* Meta panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
        {/* Excerpt */}
        <div>
          <SidebarField
            section="blog"
            fieldKey="excerpt"
            multiline
            rows={3}
            maxLength={500}
            label={`${t("dashboard.sitesBlogPost.excerpt")} (${excerpt.length}/500)`}
            value={excerpt}
            onChange={(val) => { setExcerpt(val); markDirty(); }}
            placeholder={locale === "en" ? "Short article summary..." : "Ringkasan singkat artikel..."}
          />
        </div>

        {/* Cover Image */}
        <div>
          <FileUpload
            label={t("dashboard.sitesBlogPost.cover")}
            value={coverImageUrl}
            onChange={(val) => { setCoverImageUrl(val); markDirty(); }}
            placeholder="https://..."
            previewSize="md"
          />
        </div>

        {/* SEO */}
        <div className="space-y-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">
              {t("dashboard.sitesBlogPost.seoTitle")} <span className="text-[10px] text-muted-foreground/60">({seoTitle.length}/255)</span>
            </label>
            <Input
              value={seoTitle}
              onChange={e => { setSeoTitle(e.target.value); markDirty(); }}
              maxLength={255}
              placeholder={locale === "en" ? "Title for search engines" : "Judul untuk mesin pencari"}
            />
          </div>
          <SidebarField
            section="blog"
            fieldKey="seo_description"
            multiline
            rows={2}
            maxLength={500}
            label={`${t("dashboard.sitesBlogPost.seoDescription")} (${seoDescription.length}/500)`}
            value={seoDescription}
            onChange={(val) => { setSeoDescription(val); markDirty(); }}
            placeholder={locale === "en" ? "Description for search engines..." : "Deskripsi untuk mesin pencari..."}
          />
          {/* Noindex toggle (Pro) */}
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">{t("dashboard.sitesBlogPost.noindex")}</span>
                {!isPremium && <span className="text-[9px] font-bold uppercase bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded-full border border-amber-500/30">Pro</span>}
              </div>
              <p className="text-[10px] text-muted-foreground/60">{t("dashboard.sitesBlogPost.noindexDesc")}</p>
            </div>
            {isPremium ? (
              <Switch
                size="sm"
                checked={noindex}
                aria-label={t("dashboard.sitesBlogPost.noindex")}
                onCheckedChange={(checked) => { setNoindex(checked); markDirty(); }}
              />
            ) : (
              <button
                type="button"
                onClick={() => router.push("/dashboard/upgrade")}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-semibold hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" /> Pro
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
