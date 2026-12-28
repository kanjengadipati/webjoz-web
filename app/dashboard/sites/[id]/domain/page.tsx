"use client";

import { useParams } from "next/navigation";
import { SiteSubNav } from "@/components/site-sub-nav";
import DomainsPage from "@/app/dashboard/domains/page";

export default function SiteDomainPage() {
  const params = useParams();
  const siteId = typeof params?.id === "string" ? params.id : "";

  return (
    <div className="space-y-4">
      {siteId && <SiteSubNav siteId={siteId} />}
      <DomainsPage />
    </div>
  );
}
