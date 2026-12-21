"use client";

import { useEffect, type ReactNode } from "react";
import { useAuthReady, useAuthToken } from "@/lib/auth-store";
import { usePermissions } from "@/hooks/use-permissions";

/**
 * Penjaga untuk rute di luar /dashboard yang hanya boleh dibuka admin/superadmin
 * (mis. /template-gallery/preview). Tanpa login → /login; login tapi bukan admin
 * → /dashboard. Konten tidak dirender sampai peran terverifikasi.
 */
export function AdminRouteGuard({ children }: { children: ReactNode }) {
  const authReady = useAuthReady();
  const token = useAuthToken();
  const { isModerator, loading } = usePermissions();

  useEffect(() => {
    if (!authReady) return;
    if (!token) {
      window.location.replace("/login");
      return;
    }
    if (!loading && !isModerator) {
      window.location.replace("/dashboard");
    }
  }, [authReady, token, loading, isModerator]);

  if (!authReady || !token || loading || !isModerator) {
    return <div className="min-h-screen bg-zinc-950" aria-hidden />;
  }
  return <>{children}</>;
}
