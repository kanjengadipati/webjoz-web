import { CompanyProfilePage } from "@/components/marketing/company-profile-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("company", "id");

export default function CompanyPage() {
  return <CompanyProfilePage lang="id" />;
}
