import type { Metadata } from "next";
import { shareImages } from "@/lib/share-image";
import HomePage from "@/components/purvex-landing-page/home-page";

// Short for the browser tab; link previews have room for the longer line.
const title = "PurveX · SOC Analyst Training";
const shareTitle = "PurveX · SOC Analyst Training in a Live Active Directory Lab";
const description =
  "Investigate real incidents in your own Active Directory lab, prove every fix, and leave with evidence employers can verify. Train on the actual SOC desk.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title: shareTitle, description, ...shareImages.openGraph },
  twitter: { title: shareTitle, description, ...shareImages.twitter },
};

export default function Page() {
  return <HomePage />;
}
