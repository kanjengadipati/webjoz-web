"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { SiteSubNav } from "@/components/site-sub-nav";
import DomainsPage from "@/app/dashboard/domains/page";
import { decodeSiteId } from "@/lib/sqids";

export default function SiteDomainPage() {
  const params = useParams();
  const siteId = typeof params?.id === "string" ? params.id : "";
  const [readyFor, setReadyFor] = useState("");

  // DomainsPage membaca ?site_id= saat dimuat, jadi isi dulu sebelum dirender.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("site_id", String(decodeSiteId(siteId)));
    window.history.replaceState(window.history.state, "", url);
    setReadyFor(siteId);
  }, [siteId]);

  return (
    <div className="space-y-4">
      {siteId && <SiteSubNav siteId={siteId} />}
      {readyFor === siteId && <DomainsPage key={siteId} />}
    </div>
  );
}
