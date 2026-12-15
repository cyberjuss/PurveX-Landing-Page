import Link from "next/link";
import { SiteChrome } from "@/components/purvex-landing-page/chrome";

// A lost visitor keeps the site's menu and gets the two places most people
// were looking for, instead of a dead end.
export default function NotFound() {
  return (
    <SiteChrome active="home">
      <section style={{ maxWidth: 560, margin: "0 auto", padding: "120px 20px 140px", textAlign: "center" }}>
        <p style={{ margin: 0, fontFamily: "var(--font-mono)", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--accent-deep)" }}>
          404 · Page not found
        </p>
        <h1 style={{ margin: "14px 0 0", fontFamily: "var(--font-display)", fontSize: "clamp(2rem, 5vw, 2.8rem)", fontWeight: 700, letterSpacing: "-.03em", lineHeight: 1.1, color: "var(--ink)" }}>
          This page moved or never existed
        </h1>
        <p style={{ margin: "16px 0 0", fontSize: "1.05rem", lineHeight: 1.6, color: "var(--ink-soft)" }}>
          Check the link, or pick up from one of these.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 32 }}>
          <Link href="/" className="sp-btn sp-btn--prim sp-btn--lg">Go to the homepage</Link>
          <Link href="/cybersecurity-training" className="sp-btn sp-btn--ghost sp-btn--lg">See the training</Link>
        </div>
      </section>
    </SiteChrome>
  );
}
