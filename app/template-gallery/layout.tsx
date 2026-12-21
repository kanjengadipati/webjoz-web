import type { Metadata } from "next";
import { AdminRouteGuard } from "@/components/admin-route-guard";

// Rute internal admin: jangan diindeks dan hanya admin/superadmin yang bisa membuka.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function TemplateGalleryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminRouteGuard>{children}</AdminRouteGuard>;
}
