/** Printable order documents and the "chat the buyer on WhatsApp" link. Pure helpers, no network. */

export interface DocItem {
  name?: string;
  qty?: number;
  quantity?: number;
  price_display?: string | null;
  price_amount?: number | null;
  /** A negative line added by an order edit; not a physical item. */
  discount?: boolean;
}

export interface DocOrder {
  order_no: string;
  customer_name: string;
  customer_phone: string;
  email?: string;
  shipping_address?: string;
  notes?: string;
  courier?: string;
  tracking_number?: string;
  payment_status?: string;
  items: DocItem[];
  subtotal?: number | null;
  shipping_fee?: number | null;
  total?: number | null;
  status: string;
  created_at: string;
}

const idr = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const qtyOf = (it: DocItem) => it.qty ?? it.quantity ?? 1;

/**
 * Digits-only international number for wa.me. "0812-3456-789" and "+62 812…"
 * both become "62812…". Returns null when the result is not a plausible number.
 */
export function normalizeWaPhone(raw: string): string | null {
  let d = (raw || "").replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  d = d.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.length >= 9 && d.length <= 15 ? d : null;
}

export type WaKind = "confirm" | "payment" | "shipped" | "done";

/** Suggests the message that fits where the order is. */
export function suggestWaKind(o: Pick<DocOrder, "status" | "payment_status" | "shipping_fee">): WaKind {
  if (o.status === "shipped") return "shipped";
  if (o.status === "done") return "done";
  if (o.payment_status === "paid" || o.status === "processing" || o.status === "confirmed") return "confirm";
  return "payment";
}

export function buildWaMessage(kind: WaKind, o: DocOrder, shopName: string, trackUrl: string): string {
  const hi = `Halo ${o.customer_name || "Kak"}, ini ${shopName || "kami"}.`;
  const no = `Pesanan ${o.order_no}`;
  const total = typeof o.total === "number" ? idr(o.total) : null;
  switch (kind) {
    case "confirm":
      return `${hi}\n${no} sudah kami terima dan sedang kami proses.\nPantau statusnya di sini: ${trackUrl}\nTerima kasih!`;
    case "payment": {
      const feeNote = o.shipping_fee == null ? "\nOngkos kirim sedang kami hitung, total final menyusul." : "";
      return `${hi}\n${no}${total ? ` dengan total ${total}` : ""} menunggu pembayaran.${feeNote}\nDetail dan pembayaran: ${trackUrl}`;
    }
    case "shipped": {
      const ship = [o.courier, o.tracking_number].filter(Boolean).join(" - ");
      return `${hi}\n${no} sudah dikirim${ship ? ` (${ship})` : ""}.\nPantau di sini: ${trackUrl}`;
    }
    case "done":
      return `${hi}\n${no} sudah selesai. Terima kasih sudah berbelanja! Kalau ada kendala, balas pesan ini ya.`;
  }
}

export function buildWaUrl(phone: string, message: string): string | null {
  const n = normalizeWaPhone(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : null;
}

const STYLE = `
  *{box-sizing:border-box} body{font:14px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;margin:0;padding:32px;max-width:760px}
  h1{font-size:22px;margin:0 0 4px} .muted{color:#555} .row{display:flex;justify-content:space-between;gap:24px;margin:16px 0}
  table{width:100%;border-collapse:collapse;margin-top:12px} th,td{padding:8px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}
  th.r,td.r{text-align:right} .tot td{border-bottom:none;padding:3px 6px} .grand td{font-weight:700;font-size:16px;border-top:2px solid #111}
  .box{border:1px solid #bbb;border-radius:6px;padding:10px 12px;white-space:pre-wrap} .badge{display:inline-block;border:1px solid #111;border-radius:4px;padding:1px 8px;font-size:12px}
  @media print{body{padding:0}}
`;

const PAY_LABEL: Record<string, string> = {
  unpaid: "BELUM DIBAYAR",
  proof_submitted: "MENUNGGU VERIFIKASI",
  paid: "LUNAS",
  refunded: "DIKEMBALIKAN",
};

function page(title: string, body: string): string {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

const dateStr = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

/** Invoice: prices, shipping, total and payment status. */
export function buildInvoiceHtml(o: DocOrder, shopName: string): string {
  const rows = o.items
    .map((it) => {
      const price = typeof it.price_amount === "number" ? idr(it.price_amount) : escapeHtml(it.price_display ?? "");
      return `<tr><td>${escapeHtml(it.name ?? "Item")}</td><td class="r">${qtyOf(it)}</td><td class="r">${price}</td></tr>`;
    })
    .join("");
  const sub = typeof o.subtotal === "number" ? idr(o.subtotal) : "-";
  const fee = o.shipping_fee == null ? "Belum ditentukan" : o.shipping_fee > 0 ? idr(o.shipping_fee) : "Gratis";
  const total = typeof o.total === "number" ? idr(o.total) : sub;
  const pay = PAY_LABEL[o.payment_status || "unpaid"] ?? "";
  const body = `
    <div class="row"><div><h1>INVOICE</h1><div class="muted">${escapeHtml(o.order_no)} · ${escapeHtml(dateStr(o.created_at))}</div></div>
      <div style="text-align:right"><strong>${escapeHtml(shopName)}</strong><br><span class="badge">${escapeHtml(pay)}</span></div></div>
    <div class="row"><div><div class="muted">Ditagihkan kepada</div><strong>${escapeHtml(o.customer_name)}</strong><br>${escapeHtml(o.customer_phone)}${o.email ? `<br>${escapeHtml(o.email)}` : ""}</div>
      ${o.shipping_address ? `<div style="max-width:300px"><div class="muted">Dikirim ke</div>${escapeHtml(o.shipping_address)}</div>` : ""}</div>
    <table><thead><tr><th>Item</th><th class="r">Jml</th><th class="r">Harga</th></tr></thead><tbody>${rows}</tbody></table>
    <table class="tot" style="margin-top:8px"><tr class="tot"><td class="r">Subtotal</td><td class="r" style="width:160px">${sub}</td></tr>
      <tr class="tot"><td class="r">Ongkos kirim</td><td class="r">${escapeHtml(fee)}</td></tr>
      <tr class="grand"><td class="r">Total</td><td class="r">${total}</td></tr></table>
    ${o.notes ? `<p class="muted">Catatan: ${escapeHtml(o.notes)}</p>` : ""}`;
  return page(`Invoice ${o.order_no}`, body);
}

/** Packing slip: what to pack and where it goes. No prices, so it can go in the parcel. */
export function buildPackingSlipHtml(o: DocOrder, shopName: string): string {
  const rows = o.items
    .filter((it) => !it.discount)
    .map((it) => `<tr><td>☐</td><td>${escapeHtml(it.name ?? "Item")}</td><td class="r">${qtyOf(it)}</td></tr>`)
    .join("");
  const body = `
    <div class="row"><div><h1>PACKING SLIP</h1><div class="muted">${escapeHtml(o.order_no)} · ${escapeHtml(dateStr(o.created_at))}</div></div>
      <div style="text-align:right"><strong>${escapeHtml(shopName)}</strong></div></div>
    <div class="box"><strong>${escapeHtml(o.customer_name)}</strong> · ${escapeHtml(o.customer_phone)}\n${escapeHtml(o.shipping_address || "Ambil di tempat")}</div>
    ${o.courier || o.tracking_number ? `<p>Kurir: <strong>${escapeHtml(o.courier || "-")}</strong>${o.tracking_number ? ` · Resi: <strong>${escapeHtml(o.tracking_number)}</strong>` : ""}</p>` : ""}
    <table><thead><tr><th style="width:28px"></th><th>Item</th><th class="r">Jml</th></tr></thead><tbody>${rows}</tbody></table>
    ${o.notes ? `<p><strong>Catatan pembeli:</strong> ${escapeHtml(o.notes)}</p>` : ""}`;
  return page(`Packing slip ${o.order_no}`, body);
}

/** Opens the document in a new tab and starts the print dialog. Returns false when the popup was blocked. */
export function printHtml(html: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
  return true;
}
