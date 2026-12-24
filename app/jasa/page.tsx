import { ServicesPage } from "@/components/marketing/services-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("service", "id");

export default function JasaPage() {
  return <ServicesPage lang="id" />;
}
