import type { Metadata } from "next";
import FounderPage from "@/components/purvex-landing-page/founder-page";

const title = "Justin Duru, Founder";
const description =
  "Meet Justin Duru, founder of PurveX, and book consulting on SIEM detection engineering, tuning, coverage reviews, and detection validation.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export default function Page() {
  return <FounderPage />;
}
