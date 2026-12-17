import { PurposeLandingPage } from "@/components/marketing/purpose-landing-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("portfolio", "id");

export default function PortfolioPage() {
  return <PurposeLandingPage purposeId="portfolio" lang="id" />;
}
