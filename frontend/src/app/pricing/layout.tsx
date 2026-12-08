import type { Metadata } from "next";

const title = "Pricing";
const description =
  "Simple pricing for PurveX — hands-on cybersecurity training on the Range and detection validation for your security operations. Start free, upgrade when you're ready.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/pricing" },
  openGraph: { title, description },
  twitter: { title, description },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
