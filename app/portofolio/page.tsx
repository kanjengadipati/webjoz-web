import { PortfolioPage } from "@/components/marketing/portfolio-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("portfolio", "id");

export default function PortofolioRoute() {
  return <PortfolioPage lang="id" />;
}
