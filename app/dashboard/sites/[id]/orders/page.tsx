"use client";

import { useParams } from "next/navigation";
import { SiteSubNav } from "@/components/site-sub-nav";
import { OrdersManager } from "@/components/orders-manager";
import { StoreChecklist } from "@/components/store-checklist";
import { decodeSiteId } from "@/lib/sqids";

export default function SiteOrdersPage() {
  const { id } = useParams();
  const siteId = decodeSiteId(id as string);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <SiteSubNav siteId={siteId} />
      <StoreChecklist siteId={siteId} />
      <OrdersManager siteId={siteId} padded={false} />
    </div>
  );
}
