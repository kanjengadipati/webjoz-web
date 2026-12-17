import { PurposeLandingPage } from "@/components/marketing/purpose-landing-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("store", "id");

export default function TokoOnlinePage() {
  return <PurposeLandingPage purposeId="store" lang="id" />;
}
