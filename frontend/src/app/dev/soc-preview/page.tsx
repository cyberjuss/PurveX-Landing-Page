import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SocCenter } from "@/components/academy/soc-center";

// The SOC Center exactly as /range/phase-2 shows it in preview mode, without
// the sign-in the portal needs. Development only: production builds answer 404.
export const metadata: Metadata = { title: "SOC Center portal preview", robots: { index: false, follow: false } };

export default function SocPortalPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <SocCenter preview />;
}
