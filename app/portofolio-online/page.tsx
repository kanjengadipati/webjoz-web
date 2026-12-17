import { OnlinePortfolioPage } from "@/components/marketing/online-portfolio-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("portfolio", "id");

export default function PortfolioPage() {
  return <OnlinePortfolioPage lang="id" />;
}
