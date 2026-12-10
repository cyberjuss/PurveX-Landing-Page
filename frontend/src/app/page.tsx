import type { Metadata } from "next";
import HomePage from "@/components/purvex-landing-page/home-page";

const title = "PurveX — Break into tech by doing the real work";
const description =
  "Investigate real incidents in your own Active Directory lab, prove every fix, and leave with evidence employers can verify. Train on the actual SOC desk.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export default function Page() {
  return <HomePage />;
}
