import type { Metadata } from "next";
import AboutPage from "@/components/purvex-landing-page/about-page";

const title = "About PurveX";
const description =
  "Small teams deserve enterprise-grade security. PurveX helps security teams prove their defenses work, and trains the people who run them.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export default function Page() {
  return <AboutPage />;
}
