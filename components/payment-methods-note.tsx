"use client";

import Link from "next/link";
import { Info } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { getSiteDashboardUrl } from "@/lib/sqids";

/**
 * Clarifies what the "Metode Pembayaran" list does. It is display-only content
 * (cart + footer) and never configures Midtrans, which is a paid-plan feature
 * managed in Pengaturan Toko → Payment Gateway.
 */
export function PaymentMethodsNote({
  paid,
  siteId,
  compact = false,
}: {
  paid: boolean;
  siteId?: number | null;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const text = paid
    ? t(
        "dashboard.sitesKatalog.methodsNotePaid",
        "Daftar ini hanya informasi untuk pembeli dan tidak mengatur Midtrans. Pembayaran online otomatis diatur di Payment Gateway."
      )
    : t(
        "dashboard.sitesKatalog.methodsNoteFree",
        "Pembeli membayar manual sesuai daftar ini, lalu Anda memverifikasi bukti bayar. Pembayaran online otomatis (Midtrans) tersedia di paket berbayar."
      );
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border border-border bg-muted/30 ${
        compact ? "px-2.5 py-2 text-[10.5px]" : "px-3 py-2.5 text-[11px]"
      } leading-relaxed text-muted-foreground`}
    >
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <p>
        {text}
        {paid && siteId ? (
          <>
            {" "}
            <Link
              href={getSiteDashboardUrl(siteId, "/store")}
              className="font-semibold text-foreground underline underline-offset-2"
            >
              {t("dashboard.sitesKatalog.methodsNoteLink", "Buka Payment Gateway")}
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
