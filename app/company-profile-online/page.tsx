import { OnlineCompanyProfilePage } from "@/components/marketing/online-company-profile-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("company", "id");

export default function CompanyPage() {
  return <OnlineCompanyProfilePage lang="id" />;
}
