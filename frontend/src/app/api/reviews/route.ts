import { NextResponse } from "next/server";
import { loadPublishedReviews } from "@/lib/academy-reviews";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public: the published, unhidden student reviews the landing page renders.
// No auth -- this is what the marketing page shows anyone.
export async function GET() {
  const reviews = await loadPublishedReviews(24);
  return NextResponse.json(
    { reviews },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
