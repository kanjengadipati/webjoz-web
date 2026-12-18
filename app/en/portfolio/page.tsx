import { PortfolioPage } from "@/components/marketing/portfolio-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("portfolio", "en");

export default function PortfolioEnPage() {
  return <PortfolioPage lang="en" />;
}
