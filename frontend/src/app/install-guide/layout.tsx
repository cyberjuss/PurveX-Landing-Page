import type { Metadata } from "next";
import { DocsShell } from "@/components/purvex-landing-page/docs-shell";

// The security-teams product's docs, not the training: unlisted and noindex.
const title = "Install guide · PurveX for Security Teams";
const description = "How to install and run PurveX detection validation on your own infrastructure.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  // Its own card, not the training's: this is the security-teams product.
  openGraph: { title, description },
  twitter: { card: "summary", title, description },
  robots: { index: false, follow: true },
};

export default function InstallGuideLayout({ children }: { children: React.ReactNode }) {
  return <DocsShell>{children}</DocsShell>;
}
