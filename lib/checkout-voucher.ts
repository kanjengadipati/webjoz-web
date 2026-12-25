import { API_BASE_URL } from "@/lib/config";

export interface AppliedVoucher {
  code: string;
  discount: number;
}

/** True when this store accepts voucher codes. Failures hide the field. */
export async function fetchVoucherEnabled(siteId: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/public/sites/${siteId}/vouchers`);
    const body = await res.json();
    return res.ok && body?.data?.enabled === true;
  } catch {
    return false;
  }
}

/** Preview only: the server checks the code again when the order is created. */
export async function validateVoucher(siteId: number, code: string, subtotal: number) {
  const res = await fetch(`${API_BASE_URL}/public/sites/${siteId}/vouchers/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, subtotal, currency: "idr" }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.message || "voucher check failed");
  return body.data as { valid: boolean; message: string; code?: string; discount_amount: number };
}
