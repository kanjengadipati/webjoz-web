import { request } from "@/lib/api/client";

export type VoucherDiscountType = "percent" | "fixed";
export type VoucherCurrencyScope = "both" | "idr" | "usd";

export interface SiteVoucher {
  id: number;
  site_id: number;
  tenant_id: number;
  code: string;
  description: string;
  discount_type: VoucherDiscountType;
  discount_value: number;
  currency_scope: VoucherCurrencyScope;
  min_amount: number;
  max_discount: number;
  max_uses: number;
  used_count: number;
  active: boolean;
  valid_from?: string | null;
  valid_until?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpsertVoucherPayload {
  code: string;
  description?: string;
  discount_type: VoucherDiscountType;
  discount_value: number;
  currency_scope: VoucherCurrencyScope;
  min_amount?: number;
  max_discount?: number;
  max_uses?: number;
  active?: boolean;
  valid_from?: string | null;
  valid_until?: string | null;
}

export async function listSiteVouchers(
  siteId: number,
  tenantId: number,
  token: string,
): Promise<SiteVoucher[]> {
  const res = await request<SiteVoucher[]>(
    `/sites/${siteId}/vouchers`,
    { headers: { "X-Tenant-ID": String(tenantId) } },
    token,
  );
  return res.data ?? [];
}

export async function createSiteVoucher(
  siteId: number,
  tenantId: number,
  token: string,
  payload: UpsertVoucherPayload,
): Promise<SiteVoucher> {
  const res = await request<SiteVoucher>(
    `/sites/${siteId}/vouchers`,
    {
      method: "POST",
      headers: { "X-Tenant-ID": String(tenantId) },
      body: JSON.stringify(payload),
    },
    token,
  );
  if (!res.data) throw new Error(res.message || "Failed to create voucher");
  return res.data;
}

export async function updateSiteVoucher(
  siteId: number,
  voucherId: number,
  tenantId: number,
  token: string,
  payload: UpsertVoucherPayload,
): Promise<SiteVoucher> {
  const res = await request<SiteVoucher>(
    `/sites/${siteId}/vouchers/${voucherId}`,
    {
      method: "PUT",
      headers: { "X-Tenant-ID": String(tenantId) },
      body: JSON.stringify(payload),
    },
    token,
  );
  if (!res.data) throw new Error(res.message || "Failed to update voucher");
  return res.data;
}

export async function deleteSiteVoucher(
  siteId: number,
  voucherId: number,
  tenantId: number,
  token: string,
): Promise<void> {
  await request(
    `/sites/${siteId}/vouchers/${voucherId}`,
    {
      method: "DELETE",
      headers: { "X-Tenant-ID": String(tenantId) },
    },
    token,
  );
}
