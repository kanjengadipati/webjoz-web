import Link from "next/link";
import { Check } from "lucide-react";
import { LANDING_PURPOSES, landingPurpose, wizardHref, type LandingLang } from "@/lib/landing-purposes";

const ALT_LABEL: Record<LandingLang, string> = { id: "English", en: "Bahasa Indonesia" };
const OTHERS_LABEL: Record<LandingLang, string> = { id: "Kebutuhan lain:", en: "Other needs:" };
const EXAMPLES_LABEL: Record<LandingLang, string> = { id: "Lihat contoh tampilan", en: "See example designs" };
const PRICING_LABEL: Record<LandingLang, string> = { id: "Lihat paket dan harga", en: "See plans and pricing" };

/** Entry-point landing page, rendered from the LANDING_PURPOSES registry. */
export function PurposeLandingPage({ purposeId, lang }: { purposeId: string; lang: LandingLang }) {
  const purpose = landingPurpose(purposeId);
  const c = purpose.copy[lang];
  const altLang: LandingLang = lang === "id" ? "en" : "id";
  const cta = wizardHref(purpose);
  const home = lang === "en" ? "/en" : "/";
  const pricingHref = lang === "en" ? "/en#pricing" : "/#pricing";
  const others = LANDING_PURPOSES.filter((p) => p.id !== purpose.id);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href={home} className="font-extrabold text-lg">
          Webjoz
        </Link>
        <Link href={purpose.path[altLang]} className="text-sm text-muted-foreground hover:text-foreground">
          {ALT_LABEL[lang]}
        </Link>
      </header>

      <section className="max-w-3xl mx-auto px-4 pt-10 pb-14 text-center space-y-5">
        <p className="inline-block rounded-full bg-primary/10 text-primary text-xs font-bold px-3 py-1">{c.badge}</p>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance">{c.h1}</h1>
        <p className="text-base sm:text-lg text-muted-foreground text-balance">{c.lead}</p>
        <div className="space-y-2 pt-2">
          <Link
            href={cta}
            className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold px-7 py-3 text-sm sm:text-base shadow-md hover:bg-primary/90"
          >
            {c.cta}
          </Link>
          <p className="text-xs text-muted-foreground">{c.ctaNote}</p>
          <Link href="/template-gallery" className="inline-block text-sm text-primary hover:underline underline-offset-4">
            {EXAMPLES_LABEL[lang]} →
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-14">
        <h2 className="text-xl sm:text-2xl font-bold mb-6 text-center">{c.featuresTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.features.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-border/50 bg-card p-5 space-y-1.5">
              <h3 className="font-bold text-sm">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-14">
        <h2 className="text-xl sm:text-2xl font-bold mb-6 text-center">{c.stepsTitle}</h2>
        <ol className="space-y-3">
          {c.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3">
              <span className="shrink-0 size-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="pt-0.5 text-sm sm:text-base">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-14">
        <div className="rounded-2xl border border-border/50 bg-muted/40 p-5 space-y-2">
          <h2 className="font-bold text-sm">{c.honestTitle}</h2>
          <ul className="space-y-1.5">
            {c.honest.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="size-4 mt-0.5 shrink-0 text-primary" />
                {h}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-12 text-center space-y-3">
        <Link
          href={cta}
          className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold px-7 py-3 text-sm sm:text-base shadow-md hover:bg-primary/90"
        >
          {c.finalCta}
        </Link>
        <div>
          <Link href={pricingHref} className="text-sm text-primary underline">
            {PRICING_LABEL[lang]}
          </Link>
        </div>
      </section>

      <footer className="max-w-3xl mx-auto px-4 pb-16 text-center text-sm text-muted-foreground">
        {OTHERS_LABEL[lang]}{" "}
        {others.map((o, i) => (
          <span key={o.id}>
            {i > 0 && " · "}
            <Link href={o.path[lang]} className="text-primary hover:underline">
              {o.copy[lang].linkLabel}
            </Link>
          </span>
        ))}
      </footer>
    </main>
  );
}
