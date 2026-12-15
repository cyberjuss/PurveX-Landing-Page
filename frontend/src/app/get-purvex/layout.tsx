import type { Metadata } from "next";

// The security-teams product's install page, not the training: unlisted.
const title = "Install · PurveX for Security Teams";
const description =
  "Install PurveX detection validation on your own infrastructure in about five minutes.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false, follow: true },
  openGraph: { title, description },
  twitter: { title, description },
};

export default function GetPurvexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
