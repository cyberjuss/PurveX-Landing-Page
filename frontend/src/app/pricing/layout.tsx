import type { Metadata } from "next";

// The security-teams product, not the training: kept out of search so a
// student looking for course pricing finds /cybersecurity-training instead.
const title = "Plans · PurveX for Security Teams";
const description =
  "Plans for PurveX detection validation: run Atomic Red Team tests on your own infrastructure and see which ones your SIEM catches. Start free.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false, follow: true },
  openGraph: { title, description },
  twitter: { title, description },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
