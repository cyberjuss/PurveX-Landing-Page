import type { Metadata } from "next";

const title = "Get PurveX";
const description =
  "Get started with PurveX — set up your account and begin hands-on cybersecurity training on the Range, with proof of skill employers can verify.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/get-purvex" },
  openGraph: { title, description },
  twitter: { title, description },
};

export default function GetPurvexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
