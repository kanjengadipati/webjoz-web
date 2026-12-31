"use client";

import { ReactNode, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isSiteRoutePath } from "@/lib/site-routes";
import { useAccentPreference, useThemePreference, persistAuthSession, resolveEffectiveTheme } from "@/lib/auth-store";
import { ToastProvider } from "@/components/toast-provider";
import { NotificationProvider } from "webjoz-ui";
import { ConfirmProvider } from "@/components/confirm-dialog";
import type { Locale } from "@/lib/i18n/translations";
import { I18nProvider, useI18n } from "@/lib/i18n/context";
import { socialLogin, linkGoogle } from "@/lib/api/auth";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { buildAttributionPayload, createAdEventId, trackAdEvent } from "@/lib/ad-tracking";

function GoogleOAuthHandler() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Try to find id_token in URL hash or query string (Google OAuth redirect flow)
    let idToken: string | null = null;

    if (window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      idToken = hashParams.get("id_token");
    }
    if (!idToken && window.location.search) {
      const searchParams = new URLSearchParams(window.location.search);
      idToken = searchParams.get("id_token");
    }

    if (!idToken) return;

    // Clean the id_token from URL immediately so the page looks normal
    if (window.history?.replaceState) {
      const cleanUrl = window.location.pathname + (window.location.search.replace(/[?&]?id_token=[^&]*/g, "").replace(/^\?$/, "") || "");
      window.history.replaceState(null, "", cleanUrl);
    }

    const isLinkMode = sessionStorage.getItem("webjoz_google_link_mode") === "true";
    const returnTo = safeRedirectPath(sessionStorage.getItem("webjoz_google_return_to")) || "/dashboard";

    if (isLinkMode) {
      sessionStorage.removeItem("webjoz_google_link_mode");
      sessionStorage.removeItem("webjoz_google_return_to");
      linkGoogle(idToken)
        .then(() => {
          sessionStorage.setItem("webjoz_google_link_success", "true");
          router.replace(returnTo);
        })
        .catch((err: unknown) => {
          console.error("Link Google failed:", err);
          router.replace("/dashboard/settings?error=link_google_failed");
        });
      return;
    }

    // Exchange id_token with backend (Normal Login)
    const regEventId = createAdEventId("registration");
    socialLogin("google", idToken, buildAttributionPayload(regEventId))
      .then((apiResponse) => {
        persistAuthSession("", apiResponse.data.access_token);
        // Hanya akun yang benar-benar baru dibuat (server menentukan)
        if (apiResponse.data.is_new_user) {
          trackAdEvent("registration", { method: "google", event_id: regEventId });
        }
        sessionStorage.removeItem("webjoz_google_return_to");

        // Smart back: push history state so back button stays in app, not Google
        window.history.pushState({ smartBack: true }, "", returnTo);
        window.history.pushState({ smartBack: true }, "", returnTo);

        // Listen for back/forward — keep user inside app
        const handlePopState = () => {
          if (!window.location.hash.includes("id_token")) {
            window.history.pushState({ smartBack: true }, "", window.location.pathname);
          }
        };
        window.addEventListener("popstate", handlePopState);
        // Cleanup after 10s (enough for user to settle)
        setTimeout(() => window.removeEventListener("popstate", handlePopState), 10000);

        router.replace(returnTo);
      })
      .catch((err: unknown) => {
        console.error("Google OAuth callback failed:", err);
        router.replace("/login?error=google_failed");
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

export function Providers({ children, defaultLocale = "id", forcedLocale }: { children: ReactNode; defaultLocale?: Locale; forcedLocale?: Locale }) {
  const pathname = usePathname();
  const theme = useThemePreference();
  const accent = useAccentPreference();

  useEffect(() => {
    function applyTheme() {
      // Rute situs hasil generate (data-site-route dari RootLayout) punya tema
      // sendiri — jangan pasang tema platform di sana.
      if (document.documentElement.dataset.siteRoute === "1" || isSiteRoutePath(pathname)) {
        document.documentElement.classList.remove("dark");
        delete document.documentElement.dataset.theme;
        return;
      }
      const effective = resolveEffectiveTheme(theme);
      document.documentElement.classList.toggle("dark", effective === "dark");
      document.documentElement.dataset.theme = effective;
      try {
        document.cookie = `webjoz_theme=${effective}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {}
    }
    applyTheme();

    // Re-evaluate every 10 minutes so "auto" mode transitions correctly at 06:00 / 18:00
    const interval = theme === "auto" ? setInterval(applyTheme, 10 * 60 * 1000) : undefined;
    return () => clearInterval(interval);
  }, [theme, pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("theme-blue", accent !== "monochrome");
  }, [accent]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const ref = urlParams.get("ref") || urlParams.get("referral_code");
      if (ref) {
        localStorage.setItem("webjoz_referral_code", ref);
      }
    }
  }, []);

  return (
    <I18nProvider defaultLocale={defaultLocale} forcedLocale={forcedLocale}>
      <LocalizedNotificationProvider>
        <ToastProvider>
          <ConfirmProvider>
            <GoogleOAuthHandler />
            {children}
          </ConfirmProvider>
        </ToastProvider>
      </LocalizedNotificationProvider>
    </I18nProvider>
  );
}

function LocalizedNotificationProvider({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const isId = locale === "id";
  const labels = isId
    ? {
        close: "Tutup",
        tones: { default: "INFO", success: "SUKSES", error: "GAGAL", warning: "PERINGATAN", info: "INFO" },
      }
    : {
        close: "Close",
        tones: { default: "DEFAULT", success: "SUCCESS", error: "ERROR", warning: "WARNING", info: "INFO" },
      };
  return (
    <NotificationProvider defaultPlacement="top-right" labels={labels}>
      {children}
    </NotificationProvider>
  );
}
