"use client";

import { useParams } from "next/navigation";
import { SiteSubNav } from "@/components/site-sub-nav";
import { WebsiteWeekCard } from "@/components/dashboard/website-week-card";
import LeadsPage from "@/app/dashboard/leads/page";
import { decodeSiteId, getSiteDashboardUrl } from "@/lib/sqids";

export default function SiteLeadsPage() {
  const params = useParams();
  const rawId = typeof params?.id === "string" ? params.id : "";
  const siteId = decodeSiteId(rawId);

  return (
    <div className="space-y-4">
      {rawId && <SiteSubNav siteId={rawId} />}
      {siteId > 0 && <WebsiteWeekCard siteId={siteId} leadsHref={getSiteDashboardUrl(siteId, "/leads")} />}
      <LeadsPage />
    </div>
  );
}