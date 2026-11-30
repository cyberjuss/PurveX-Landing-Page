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
