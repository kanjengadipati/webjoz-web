import { request } from "@/lib/api/client";

export type IndustryCustomStatus = "new" | "alias_added" | "industry_added" | "ignored";

/** One review row: every free-text specialization with the same normalized label. */
export interface IndustryCustomGroup {
  label_normalized: string;
  sample_label: string;
  sample_text: string;
  total: number;
  edited_count: number;
  first_seen: string;
  last_seen: string;
  status: IndustryCustomStatus;
  mapped_industry_id: string;
}

export interface IndustryCustomList {
  items: IndustryCustomGroup[];
  total: number;
  page: number;
}

export const ADMIN_INDUSTRY_CUSTOM_PATH = "/ai/admin/industry-custom";

export function fetchIndustryCustom(
  token: string,
  params: { status?: IndustryCustomStatus | "all"; page?: number; limit?: number; hidePreview?: boolean } = {},
) {
  const qs = new URLSearchParams();
  qs.set("status", params.status ?? "new");
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.hidePreview) qs.set("hide_preview", "true");
  return request<IndustryCustomList>(`${ADMIN_INDUSTRY_CUSTOM_PATH}?${qs.toString()}`, {}, token);
}

export function reviewIndustryCustom(
  token: string,
  body: { label_normalized: string; status: IndustryCustomStatus; mapped_industry_id?: string },
) {
  return request<{ updated: number }>(
    `${ADMIN_INDUSTRY_CUSTOM_PATH}/review`,
    { method: "PATCH", body: JSON.stringify(body) },
    token,
  );
}
