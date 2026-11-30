"use client";

import { useEffect } from "react";

// Sends one report per distinct error to /api/client-error, capped per page
// load so a runaway loop can't flood. Catches plain JS errors, unhandled promise
// rejections and -- the case that cost a whole debugging session once -- CSP
// violations, which is how a blocked clip, image or script shows up.
const MAX_PER_LOAD = 12;
const seen = new Set<string>();
let sent = 0;

export function reportClientError(
  source: "client" | "csp" | "boundary",
  message: string,
  stack?: string | null,
  context?: Record<string, unknown>
): void {
  if (sent >= MAX_PER_LOAD || typeof window === "undefined") return;
  const key = `${source}:${message}`.slice(0, 200);
  if (seen.has(key)) return;
  seen.add(key);
  sent += 1;
  try {
    const body = JSON.stringify({
      source,
      message: String(message).slice(0, 2000),
      stack: stack ? String(stack).slice(0, 6000) : undefined,
      url: window.location.href,
      context,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/client-error", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/client-error", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {
    // Reporting must never throw.
  }
}

export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => reportClientError("client", e.message || "error", e.error?.stack, { file: e.filename, line: e.lineno, col: e.colno });
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { message?: string; stack?: string } | undefined;
      reportClientError("client", r?.message || String(e.reason) || "unhandledrejection", r?.stack);
    };
    const onCsp = (e: SecurityPolicyViolationEvent) =>
      reportClientError("csp", `CSP blocked ${e.violatedDirective}: ${e.blockedURI}`, undefined, { directive: e.violatedDirective, blocked: e.blockedURI });
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    document.addEventListener("securitypolicyviolation", onCsp);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      document.removeEventListener("securitypolicyviolation", onCsp);
    };
  }, []);
  return null;
}
