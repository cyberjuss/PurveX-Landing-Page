import "server-only";
import { supabaseAdmin } from "@/lib/supabase-admin";

// One place every captured error flows through: a line in the platform logs
// always, and a row in error_log when the table exists, so client errors (which
// never reach server logs on their own), server errors and render-boundary
// errors are all visible and queryable in one spot.
export type ErrorSource = "server" | "client" | "csp" | "boundary";

export type ErrorEntry = {
  source: ErrorSource;
  message?: string | null;
  stack?: string | null;
  url?: string | null;
  userAgent?: string | null;
  context?: Record<string, unknown> | null;
};

export async function logError(e: ErrorEntry): Promise<void> {
  const row = {
    source: e.source,
    message: e.message?.slice(0, 2000) ?? null,
    stack: e.stack?.slice(0, 6000) ?? null,
    url: e.url?.slice(0, 500) ?? null,
    user_agent: e.userAgent?.slice(0, 400) ?? null,
    context: e.context ?? null,
  };
  console.error(`[error:${e.source}] ${row.message ?? ""}${row.url ? ` @ ${row.url}` : ""}`);
  if (!supabaseAdmin) return;
  try {
    const { error } = await supabaseAdmin.from("error_log").insert(row);
    // Before the table ships, a missing-table error is expected and silent.
    if (error && !/does not exist|schema cache|relation/i.test(error.message)) {
      console.error("error_log insert failed", error.message);
    }
  } catch {
    // Logging must never throw into the path that called it.
  }
}
