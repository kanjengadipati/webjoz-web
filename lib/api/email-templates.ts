import { request } from "./client";
export interface PaginationMeta {
  page?: number;
  limit?: number;
  total?: number;
  total_pages?: number;
}

export interface EmailTemplate {
  id: number;
  key: string;
  name: string;
  subject: string;
  body_html: string;
  body_text: string;
  language: string;
  variables: string;
  is_active: boolean;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface EmailTemplateListResponse {
  data: EmailTemplate[];
  meta: PaginationMeta;
}

export interface TemplateKeys {
  [key: string]: string;
}

export interface PreviewResponse {
  subject: string;
  body_html: string;
  body_text: string;
  key: string;
  language: string;
}

export async function fetchEmailTemplates(token: string | null, params?: { page?: number; limit?: number; search?: string; language?: string }) {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.limit) searchParams.set("limit", params.limit.toString());
  if (params?.search) searchParams.set("search", params.search);
  if (params?.language) searchParams.set("language", params.language);
  return request<EmailTemplateListResponse>(`/admin/email-templates?${searchParams.toString()}`, {}, token ?? undefined);
}

export async function fetchEmailTemplate(token: string | null, id: number) {
  return request<EmailTemplate>(`/admin/email-templates/${id}`, {}, token ?? undefined);
}

export async function createEmailTemplate(token: string | null, data: {
  key: string;
  name: string;
  subject: string;
  body_html: string;
  body_text?: string;
  language: string;
  variables?: string;
  is_active?: boolean;
  description?: string;
}) {
  return request<EmailTemplate>("/admin/email-templates", {
    method: "POST",
    body: JSON.stringify(data),
  }, token ?? undefined);
}

export async function updateEmailTemplate(token: string | null, id: number, data: {
  name?: string;
  subject?: string;
  body_html?: string;
  body_text?: string;
  language?: string;
  variables?: string;
  is_active?: boolean;
  description?: string;
}) {
  return request<EmailTemplate>(`/admin/email-templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }, token ?? undefined);
}

export async function deleteEmailTemplate(token: string | null, id: number) {
  return request<null>(`/admin/email-templates/${id}`, { method: "DELETE" }, token ?? undefined);
}

export async function fetchTemplateKeys(token: string | null) {
  return request<TemplateKeys>("/admin/email-templates/keys", {}, token ?? undefined);
}

export async function previewEmailTemplate(token: string | null, key: string, language: string, data?: Record<string, unknown>) {
  const params = new URLSearchParams({ language });
  if (data) params.set("data", JSON.stringify(data));
  return request<PreviewResponse>(`/admin/email-templates/preview/${key}?${params.toString()}`, {}, token ?? undefined);
}

export async function testSendEmailTemplate(token: string | null, key: string, language: string, toEmail: string, data?: Record<string, unknown>) {
  return request<{ message: string }>(`/admin/email-templates/preview/${key}/test-send?language=${language}`, {
    method: "POST",
    body: JSON.stringify({ to_email: toEmail, data: data ? JSON.stringify(data) : "" }),
  }, token ?? undefined);
}
