import { PurposeLandingPage } from "@/components/marketing/purpose-landing-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("company", "id");

export default function CompanyPage() {
  return <PurposeLandingPage purposeId="company" lang="id" />;
}
