import { PurposeLandingPage } from "@/components/marketing/purpose-landing-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("company", "en");

export default function CompanyEnPage() {
  return <PurposeLandingPage purposeId="company" lang="en" />;
}
