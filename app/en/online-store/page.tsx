import { OnlineStorePage } from "@/components/marketing/online-store-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("store", "en");

export default function OnlineStoreEnPage() {
  return <OnlineStorePage lang="en" />;
}
