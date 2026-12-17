import { OnlineStorePage } from "@/components/marketing/online-store-page";
import { landingMetadata } from "@/lib/landing-metadata";

export const metadata = landingMetadata("store", "id");

export default function TokoOnlinePage() {
  return <OnlineStorePage lang="id" />;
}
