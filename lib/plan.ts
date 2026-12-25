/**
 * Single source of truth for plan feature gating in the web console.
 * Mirrors api/internal/modules/plan/features.go.
 */

export function isPaidPlan(slug?: string | null): boolean {
  const s = (slug ?? "").trim().toLowerCase();
  return s !== "" && s !== "free";
}

/** SEO Booster is included in Pro and Agensi (enterprise), not Free or Starter (Usaha). */
export function hasSEO(slug?: string | null): boolean {
  const s = (slug ?? "").trim().toLowerCase();
  return s === "pro" || s === "enterprise";
}

/**
 * Returns the localized plan display name based on slug, falling back to the
 * database plan name when no translation key matches.
 */
export function getLocalizedPlanName(
  slug: string,
  dbFallback: string,
  t: (key: string, fallback?: string) => string,
): string {
  const s = (slug ?? "").trim().toLowerCase();
  switch (s) {
    case "free":
      return t("landing.planNameFree", dbFallback || "Gratis");
    case "starter":
      return t("landing.planNameStarter", dbFallback || "Usaha");
    case "pro":
      return t("landing.planNamePro", dbFallback || "Pro");
    case "enterprise":
      return t("landing.planNameEnterprise", dbFallback || "Agensi");
    default:
      return dbFallback;
  }
}
