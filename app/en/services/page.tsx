import { ServicesPage } from "@/components/marketing/services-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("service", "en");

export default function ServicesEnPage() {
  return <ServicesPage lang="en" />;
}
