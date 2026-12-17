import { PurposeLandingPage } from "@/components/marketing/purpose-landing-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("store", "en");

export default function OnlineStoreEnPage() {
  return <PurposeLandingPage purposeId="store" lang="en" />;
}
