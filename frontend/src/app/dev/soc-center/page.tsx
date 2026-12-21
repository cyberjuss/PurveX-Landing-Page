import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SocCenter } from "@/components/academy/soc-center";

// Design preview of the Phase 2 SOC Center (mission map, one-time Sentinel
// setup, mission console) on demo data. Development only: production builds answer 404.
export const metadata: Metadata = { title: "SOC Center preview", robots: { index: false, follow: false } };

export default function SocCenterPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <SocCenter demo />;
}
