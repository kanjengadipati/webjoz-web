import { OnlinePortfolioPage } from "@/components/marketing/online-portfolio-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("portfolio", "en");

export default function PortfolioEnPage() {
  return <OnlinePortfolioPage lang="en" />;
}
