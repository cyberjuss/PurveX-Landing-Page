"use client";

import { usePathname } from "next/navigation";

// Next.js re-mounts template.tsx (unlike layout.tsx) on every navigation,
// which is what makes it the right place for a route-transition animation
// that applies uniformly across the whole site -- both client-side nav and
// a hard refresh get the same fade instead of popping in instantly.
//
// Opacity only, deliberately no transform: several pages (chrome.tsx's
// fixed background layer, scroll-progress bar, and mobile menu overlay)
// use `position: fixed` nested inside what this wraps. A `transform` on an
// ancestor -- even a resting `translateY(0)` after the animation ends --
// creates a new CSS containing block and permanently breaks those fixed
// elements' viewport positioning, not just during the transition. Opacity
// has the same effect only while it's below 1, and this always settles at
// exactly 1, so nothing stays broken once the fade completes.
//
// Academy keeps its own sticky header and pop-overs, so it skips the
// animation wrapper. A fill-mode animation on an ancestor is enough to
// clip those menus into the header bar.
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Range renders at /range (and still /academy directly), both skip the wrapper.
  if (pathname?.startsWith("/academy") || pathname?.startsWith("/range")) return children;

  return (
    <>
      <div className="pvrx-page-enter">{children}</div>
      <style>{`
        @keyframes pvrx-page-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        /* The content area slides in from the right, for a directional, app-like
           transition. Safe to transform because every fixed/sticky element (the
           background, the scroll-progress bar, the nav and the menus) lives
           OUTSIDE .sp-main -- transforming it never creates a containing block
           for them. The overflow from the slide is clipped by .sp (overflow-x:
           clip), so it never adds a horizontal scrollbar. */
        @keyframes pvrx-content-enter {
          from { opacity: 0; transform: translateX(42px); }
          to { opacity: 1; transform: none; }
        }
        .pvrx-page-enter {
          animation: pvrx-page-enter 0.34s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .pvrx-page-enter .sp-main {
          animation: pvrx-content-enter 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .pvrx-page-enter, .pvrx-page-enter .sp-main { animation: none; }
        }
      `}</style>
    </>
  );
}
