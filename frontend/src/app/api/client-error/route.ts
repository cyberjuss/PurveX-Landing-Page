import { NextResponse } from "next/server";
import { logError, type ErrorSource } from "@/lib/error-log";

export const runtime = "nodejs";

// Where the browser reports its own errors (JS exceptions, unhandled rejections,
// CSP violations, render-boundary crashes) -- the ones that never reach the
// server on their own. It is unauthenticated by necessity, so it is rate limited
// per IP and every field is capped, and it only ever writes to the error log.
const WINDOW_MS = 60_000;
const PER_WINDOW = 40;
const hits = new Map<string, { n: number; reset: number }>();

function limited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.reset) {
    hits.set(ip, { n: 1, reset: now + WINDOW_MS });
    if (hits.size > 5000) for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
    return false;
  }
  h.n += 1;
  return h.n > PER_WINDOW;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 20_000) return NextResponse.json({ ok: false }, { status: 413 });
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);
  const source: ErrorSource = body.source === "csp" || body.source === "boundary" ? body.source : "client";
  await logError({
    source,
    message: str(body.message, 2000),
    stack: str(body.stack, 6000),
    url: str(body.url, 500),
    userAgent: request.headers.get("user-agent"),
    context: body.context && typeof body.context === "object" ? (body.context as Record<string, unknown>) : null,
  });
  return NextResponse.json({ ok: true });
}
