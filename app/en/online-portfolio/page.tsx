import { PurposeLandingPage } from "@/components/marketing/purpose-landing-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("portfolio", "en");

export default function PortfolioEnPage() {
  return <PurposeLandingPage purposeId="portfolio" lang="en" />;
}
