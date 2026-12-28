"use client";

import { useParams } from "next/navigation";
import { SiteSubNav } from "@/components/site-sub-nav";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";
import { decodeSiteId } from "@/lib/sqids";

interface SitePageShellProps {
  siteId: number | string;
  width?: "wide" | "medium" | "default";
  className?: string;
  children: React.ReactNode;
}

export function SitePageShell({
  siteId,
  width = "default",
  className,
  children,
}: SitePageShellProps) {
  const encodedId = typeof siteId === "number" ? String(siteId) : decodeSiteId(siteId as string);
  const { t } = useI18n();

  return (
    <div
      className={`space-y-6 ${
        width === "wide"
          ? "max-w-7xl mx-auto pb-12"
          : width === "medium"
            ? "max-w-4xl mx-auto pb-16"
            : ""
      } ${className || ""}`}
    >
      <SiteSubNav siteId={siteId} />
      {children}
    </div>
  );
}