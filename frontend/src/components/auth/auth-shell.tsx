"use client";

import Image from "next/image";
import Link from "next/link";
import { ReactNode } from "react";
import { Home as HomeIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  hideHeader?: boolean;
  /** "dark" (default) matches the original account-flow treatment, used by
   * forgot/reset-password. "light" matches the rest of the marketing site
   * (white background, #6a5cff purple accent, same as chrome.tsx's --accent)
   * -- used by the newer portal account pages (/account/*, /pricing,
   * /get-purvex) so navigating from /platform's pricing cards doesn't jump
   * to a different color scheme. */
  theme?: "dark" | "light";
  /** "lg" (default) is the original wide layout (pricing's 2-card grid).
   * "md" fits a content page (a command block, a short numbered list) --
   * wider than a login form so a terminal command doesn't wrap awkwardly.
   * "sm" caps everything at a normal login-form width. */
  width?: "sm" | "md" | "lg";
  /** When true, drop the bordered/shadowed card entirely -- title and form
   * sit directly on the page background instead of inside a panel. */
  bare?: boolean;
}

// Plain px values via inline style, not Tailwind arbitrary-value classes
// (`max-w-[440px]`) picked from a lookup object -- Tailwind's build-time
// class scanner isn't reliable about generating CSS for classes assembled
// that way instead of appearing directly in a className. Inline style has
// no such dependency.
const WIDTH_PX: Record<"sm" | "md" | "lg", number | undefined> = {
  sm: 440,
  md: 640,
  lg: undefined, // falls back to the max-w-5xl Tailwind class below
};

// Shared by every AuthShell-based form so inputs stay pixel-identical by
// construction instead of by each page independently copying the same
// string. Two variants, matching AuthShell's own "theme" prop: LIGHT for
// login/signup (theme="light"), DARK for forgot/reset-password
// (theme="dark", the original account-flow treatment).
// text-base (16px) on mobile, dropping to text-sm (14px) from md up --
// anything smaller than 16px makes iOS Safari zoom the page in on focus,
// which is what breaks typing on a phone.
// pl-10 makes room for the leading icon every one of these fields has;
// pr-4 is the plain default since only the password fields have a
// trailing eye-toggle button, and they already append their own larger
// pr-* to make room for it. A symmetric px-10 was wasting 40px of the
// input's width on the side with nothing in it -- felt fine on a wide
// desktop field, but visibly cramped the typing area on a phone.
export const AUTH_INPUT_CLASSNAME_LIGHT =
  "w-full rounded-2xl border border-[var(--pvrx-border-light)] bg-white pl-10 pr-4 py-4 text-base md:text-sm text-slate-900 shadow-none transition placeholder:text-slate-400 focus:border-[rgba(106,92,255,0.6)] focus:outline-none focus:ring-4 focus:ring-[rgba(106,92,255,0.12)] disabled:opacity-60";
export const AUTH_INPUT_CLASSNAME_DARK =
  "w-full rounded-2xl border border-white/10 bg-[#0c1220] pl-10 pr-4 py-4 text-base md:text-sm text-white shadow-none transition placeholder:text-slate-500 focus:border-[rgba(72,99,255,0.75)] focus:outline-none focus:ring-4 focus:ring-[rgba(72,99,255,0.12)] disabled:opacity-100";

export function AuthShell({ title, subtitle, children, className, hideHeader = false, theme = "dark", width = "lg", bare = false }: AuthShellProps) {
  const isLight = theme === "light";
  const maxWidthPx = WIDTH_PX[width];
  const maxWidthClass = maxWidthPx ? undefined : "max-w-5xl";
  const maxWidthStyle = maxWidthPx ? { maxWidth: `${maxWidthPx}px` } : undefined;

  return (
    <div
      className={cn(
        "relative flex h-screen flex-col overflow-hidden px-4 py-8 sm:px-6 sm:py-10 auth-shell-enter",
        isLight ? "bg-white text-slate-900" : "bg-[#060810] text-slate-100"
      )}
    >
      {/* Orbs - same as landing. Sized down and dimmed below sm: at 600px/500px
          wide with a 100px blur, these are bigger than most phone viewports
          are tall -- on a short page like a bare passcode form, the "ambient
          glow" ends up sitting directly behind the input instead of softly
          in the background. */}
      <div className="pointer-events-none fixed inset-0">
        <div
          className={cn(
            "absolute -left-24 top-0 h-[260px] w-[260px] rounded-full blur-[50px] sm:h-[600px] sm:w-[600px] sm:blur-[100px]",
            isLight ? "bg-[rgba(106,92,255,0.05)] sm:bg-[rgba(106,92,255,0.08)]" : "bg-[rgba(72,99,255,0.08)] sm:bg-[rgba(72,99,255,0.13)]"
          )}
          style={{ animation: "ct-orbit 22s ease-in-out infinite" }}
        />
        <div
          className={cn(
            "absolute right-[-5rem] bottom-[5%] h-[220px] w-[220px] rounded-full blur-[50px] sm:h-[500px] sm:w-[500px] sm:blur-[100px]",
            isLight ? "bg-[rgba(106,92,255,0.04)] sm:bg-[rgba(106,92,255,0.06)]" : "bg-[rgba(72,99,255,0.06)] sm:bg-[rgba(72,99,255,0.10)]"
          )}
          style={{ animation: "ct-orbit 28s ease-in-out infinite reverse" }}
        />
      </div>

      {
        // Always rendered, independent of hideHeader -- this is the way
        // back to the rest of the site, not part of the "welcome" header a
        // page might suppress because it renders its own heading. Pinned
        // to the top-left corner, independent of the form's own width.
        // shrink-0 keeps its natural height inside the flex column below,
        // rather than being squeezed by the centering block's flex-1.
        <div className="relative z-20 flex shrink-0 items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="Home"
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition",
              isLight
                ? "border-[var(--pvrx-border-light)] bg-white text-slate-900 hover:bg-slate-50"
                : "border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.06]"
            )}
          >
            <HomeIcon className="h-5 w-5" />
          </Link>
          {isLight && (
            // The light theme is only the security-teams product (/account/*,
            // /pricing, /get-purvex, /my-license). A student who lands here
            // from an old link gets a way to the training.
            <p className="text-right text-xs text-slate-500 sm:text-sm">
              <span className="font-semibold text-slate-700">PurveX for Security Teams</span>
              <span className="hidden sm:inline"> · </span>
              <br className="sm:hidden" />
              <Link href="/cybersecurity-training" className="font-semibold text-[#5546e0] hover:underline">
                Looking for analyst training?
              </Link>
            </p>
          )}
        </div>
      }

      <div
        // flex-1 fills whatever height the nav row above didn't use, out of
        // the outer h-screen box -- no magic-number min-height to keep in
        // sync with the nav's actual height. overflow-y-auto is a safety
        // net for a card genuinely taller than the remaining space, so
        // that inner region scrolls instead of the whole page.
        className={cn("relative z-10 mx-auto flex w-full flex-1 items-center justify-center overflow-y-auto py-4", maxWidthClass)}
        style={maxWidthStyle}
      >
        <div
          className={cn(
            hideHeader || bare
              ? "mx-auto w-full px-0 py-0"
              : isLight
                ? "w-full rounded-[36px] border border-[var(--pvrx-border-light)] bg-white px-4 py-8 shadow-[0_40px_100px_-40px_rgba(15,23,42,0.18)] sm:px-8 sm:py-10"
                : "w-full rounded-[36px] border border-white/8 bg-[rgba(10,17,31,0.6)] px-4 py-8 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:px-8 sm:py-10",
            className
          )}
        >
          {!hideHeader && (
            <div className={cn("flex flex-col items-center text-center", bare ? "mb-6" : "mb-10")}>
              <div className={cn("mb-5 flex h-16 w-16 items-center justify-center rounded-[20px] border shadow-[0_18px_48px_-22px_rgba(15,23,42,0.25)]", isLight ? "border-[var(--pvrx-border-light)] bg-white" : "border-white/10 bg-white/95")}>
                <Image src="/logo.png" alt="" width={42} height={42} priority />
              </div>
              {title ? (
                <h1 className={cn("font-display font-semibold tracking-tight", bare ? "text-2xl" : "text-3xl sm:text-[2.125rem]", isLight ? "text-slate-900" : "text-white")}>
                  {title}
                </h1>
              ) : null}
              {subtitle ? (
                <p className={cn("mt-2.5 max-w-sm text-sm leading-6", isLight ? "text-slate-500" : "text-slate-400")}>
                  {subtitle}
                </p>
              ) : null}
            </div>
          )}

          {children}
        </div>
      </div>

      <style>{`
        @keyframes ct-orbit {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(60px, -40px) scale(1.08); }
          50% { transform: translate(-30px, 50px) scale(0.95); }
          75% { transform: translate(40px, 20px) scale(1.05); }
        }
        @keyframes auth-shell-enter {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .auth-shell-enter { animation: auth-shell-enter 0.32s cubic-bezier(0.16,1,0.3,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .auth-shell-enter { animation: none; }
        }
      `}</style>
    </div>
  );
}
