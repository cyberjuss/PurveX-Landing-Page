// Runs once when a server instance boots. A production server with no Supabase
// service key would silently fall back to in-memory maps and lose every write on
// the next restart, with no alarm -- so we refuse to start instead. Guarded
// against the build phase (the key is a runtime secret, not always present at
// build) so this can never false-positive and break the build.
export async function register(): Promise<void> {
  const building = process.env.NEXT_PHASE === "phase-production-build";
  // Only hard-fail on REAL production. On Vercel, preview deployments also run
  // with NODE_ENV=production but are throwaway and may lack the production-only
  // service-role key -- there, falling back to in-memory is fine, and refusing
  // to start would 500 the whole preview (and any preview promoted to a domain).
  // Off Vercel (self-host), VERCEL_ENV is unset, so guard on NODE_ENV instead.
  const isRealProduction = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === "production"
    : process.env.NODE_ENV === "production";
  if (!building && process.env.NEXT_RUNTIME === "nodejs" && isRealProduction) {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error(
        "Supabase is not configured in production (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY). Refusing to start rather than silently losing writes to memory."
      );
    }
  }
}

// Next calls this for every uncaught error thrown while handling a request --
// API routes, server components, route handlers -- so server-side failures are
// captured in one place instead of only scrolling past in the platform logs.
export async function onRequestError(
  err: unknown,
  request: { path?: string; method?: string },
  context: { routerKind?: string; routePath?: string; routeType?: string }
): Promise<void> {
  // Imported lazily so the instrumentation module stays edge/runtime-agnostic.
  const { logError } = await import("@/lib/error-log");
  const e = err as Error | undefined;
  await logError({
    source: "server",
    message: e?.message ?? String(err),
    stack: e?.stack ?? null,
    url: request?.path ?? context?.routePath ?? null,
    context: { method: request?.method, routerKind: context?.routerKind, routeType: context?.routeType },
  });
}
