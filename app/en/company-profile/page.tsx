import { CompanyProfilePage } from "@/components/marketing/company-profile-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("company", "en");

export default function CompanyEnPage() {
  return <CompanyProfilePage lang="en" />;
}
