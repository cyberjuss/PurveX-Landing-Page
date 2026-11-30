"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { reportClientError } from "@/components/error-reporter";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") console.error(error);
    // A rendered boundary means a real crash on this surface: report it.
    reportClientError("boundary", error.message || "render error", error.stack, { digest: error.digest });
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl border border-destructive/30 bg-card/80 backdrop-blur-sm px-10 py-12 max-w-md shadow-sm">
        <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-4" aria-hidden />
        <h1 className="text-xl font-semibold text-foreground font-[family-name:var(--font-display)]">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          An unexpected error occurred in this part of the app. Try again, or head back home.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-card/80 transition-colors"
          >
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
