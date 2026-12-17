import { OnlineCompanyProfilePage } from "@/components/marketing/online-company-profile-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("company", "en");

export default function CompanyEnPage() {
  return <OnlineCompanyProfilePage lang="en" />;
}
