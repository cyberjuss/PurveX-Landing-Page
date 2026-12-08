import type { Metadata } from "next";
// The full platform page is kept in @/components/purvex-landing-page/platform-page
// for launch -- swap the render below back to <PlatformPage /> when it ships.
import PlatformComingSoon from "@/components/purvex-landing-page/platform-coming-soon";

const title = "PurveX Platform — Coming soon";
const description =
  "PurveX runs real attack tests against your SIEM and shows exactly where an alert failed. Join the waitlist to be first in.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export default function Page() {
  return <PlatformComingSoon />;
}
