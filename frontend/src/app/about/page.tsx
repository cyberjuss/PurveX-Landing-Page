import type { Metadata } from "next";
import AboutPage from "@/components/purvex-landing-page/about-page";

const title = "About PurveX";
const description =
  "PurveX exists to close the gap between learning technology and doing it. We train people on real systems doing the real work, so skill is proven on the job, not memorized for an exam.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { title, description },
};

export default function Page() {
  return <AboutPage />;
}
