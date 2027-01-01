import { NextResponse, type NextRequest } from "next/server";

// A base64 nonce from the Web Crypto API. The proxy runs on the Edge runtime,
// where Node's crypto.randomBytes is not available -- using it throws on every
// request (a 500 that freezes deploys). crypto.getRandomValues + btoa work on
// both Edge and Node.
function makeNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

// Security middleware: applies hardened headers to all routes.

// Very lightweight in-memory rate limiter (best-effort; per-instance only).
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 100;
// Store: ip -> { count, expires }
const rateLimitStore: Map<string, { count: number; expires: number }> = new Map();

export default function proxy(request: NextRequest) {
  const isDev = process.env.NODE_ENV !== "production";

  // Basic rate limiting for API routes, and for credential checks so IDs
  // cannot be guessed in bulk.
  if (request.nextUrl.pathname.startsWith("/api") || request.nextUrl.pathname.startsWith("/verify")) {
    // NextRequest has no .ip property in current Next.js (Vercel's edge
    // network sets these headers instead) -- x-forwarded-for is the
    // primary signal, x-real-ip a secondary one some proxies set instead.
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const now = Date.now();
    const entry = rateLimitStore.get(ip);
    if (!entry || entry.expires < now) {
      rateLimitStore.set(ip, { count: 1, expires: now + RATE_LIMIT_WINDOW_MS });
    } else {
      entry.count += 1;
      if (entry.count > RATE_LIMIT_MAX) {
        return new NextResponse("Too Many Requests", {
          status: 429,
          headers: { "Retry-After": "60" },
        });
      }
      rateLimitStore.set(ip, entry);
    }
  }

  const nonce = makeNonce();

  // Relax CSP in dev so Next.js dev runtime (inline bootstraps, ws) can run.
  const csp = isDev
    ? [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' http: https:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://*.supabase.co",
        // Proof-clip videos and their poster frames stream from the private
        // Supabase bucket (the clip URL redirects there), so media must allow it.
        "media-src 'self' blob: https://*.supabase.co",
        "font-src 'self' data:",
        "connect-src 'self' https://*.supabase.co http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*",
        "worker-src 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ")
    : [
        "default-src 'self'",
        // Every script the app ships carries the nonce, and 'strict-dynamic'
        // lets those load what they need. The https: and http: after it are
        // only a fallback for browsers too old to know 'strict-dynamic';
        // modern ones ignore them. There used to be a script-src-elem here
        // that repeated https: and http: without 'strict-dynamic', and for
        // <script> tags that rule wins, so a script element from any site on
        // the internet was allowed. Without it, script-src governs elements.
        `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https: http:`,
        "script-src-attr 'none'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://*.supabase.co",
        // Proof-clip videos and their poster frames stream from the private
        // Supabase bucket (the clip URL redirects there), so media must allow it.
        "media-src 'self' blob: https://*.supabase.co",
        "font-src 'self' data:",
        "connect-src 'self' https://*.supabase.co http://localhost:* http://127.0.0.1:*",
        "worker-src 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ");

  // The labs' Python worker gets its own, tighter policy: it may load the
  // self-hosted Pyodide files and compile WebAssembly, and nothing else.
  const workerCsp = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'";
  const cspValue = request.nextUrl.pathname === "/lab-python-worker.js" ? workerCsp : csp;

  // Next.js auto-applies the nonce to every framework script (chunk loaders,
  // hydration data) by reading the CSP header back off the *request* during
  // rendering -- not the response. Setting it only on the response (as every
  // online example shows) left every chunk unnoticed, so 'strict-dynamic'
  // never had a first trusted script to bootstrap from and the whole site
  // ran with no client JS at all. Both headers need the same nonce.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspValue);
  const res = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  res.headers.set("Content-Security-Policy", cspValue);
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Permissions-Policy", "geolocation=(), microphone=(self), camera=(), interest-cohort=()");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  res.headers.set("Origin-Agent-Cluster", "?1");

  return res;
}

export const config = {
  matcher: "/:path*",
};
