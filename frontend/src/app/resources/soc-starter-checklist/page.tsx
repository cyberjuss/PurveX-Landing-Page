import type { Metadata } from "next";
import { shareImages } from "@/lib/share-image";
import Link from "next/link";
import { CHECKLIST_LEAD, CHECKLIST_SECTIONS } from "@/lib/soc-checklist";

const title = "SOC Analyst Starter Checklist: what a Tier 1 needs on day one";
const description =
  "Everything a Tier 1 SOC analyst needs on day one — fundamentals, networking, Windows and AD, the SIEM, how to work an alert, attacks to recognize, and more. A free PurveX resource.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resources/soc-starter-checklist" },
  openGraph: { title, description, ...shareImages.openGraph },
  twitter: { title, description, ...shareImages.twitter },
};

export default function SocStarterChecklist() {
  return (
    <main className="rz">
      <Link href="/" className="rz__home">
        ← PurveX
      </Link>
      <article className="rz__sheet">
        <p className="rz__kicker">PurveX · Free resource</p>
        <h1 className="rz__title">The SOC Analyst Starter Checklist</h1>
        <p className="rz__lead">{CHECKLIST_LEAD} Keep it next to your SIEM.</p>

        {CHECKLIST_SECTIONS.map((section) => (
          <section key={section.title} className="rz__section">
            <h2 className="rz__h2">{section.title}</h2>
            {section.blurb && <p className="rz__blurb">{section.blurb}</p>}
            <ol className="rz__list">
              {section.items.map((it) => (
                <li key={it.term}>
                  <strong>{it.term}</strong>
                  <span>{it.note}</span>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <div className="rz__cta">
          <p>Want to practice all of this in a real environment?</p>
          <Link href="/cybersecurity-training" className="rz__btn">Start training free</Link>
        </div>
      </article>
      <style>{RZ_CSS}</style>
    </main>
  );
}

const RZ_CSS = `
.rz__home { display: inline-block; margin: 0 0 16px; font-size: 14px; font-weight: 600; color: #5546e0; text-decoration: none; }
.rz__home:hover { text-decoration: underline; }
.rz { max-width: 820px; margin: 0 auto; padding: 56px 20px 80px; color: #0f172a; font-family: var(--font-space-grotesk, system-ui, sans-serif); }
.rz__sheet { border: 1px solid rgba(15,23,42,0.1); border-left: 3px solid #5546e0; padding: 36px 34px 40px; background: #fff; }
.rz__kicker { margin: 0 0 10px; font-family: ui-monospace, monospace; font-size: 12.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #5546e0; }
.rz__title { margin: 0 0 12px; font-size: clamp(28px, 5vw, 40px); font-weight: 650; letter-spacing: -0.02em; line-height: 1.08; }
.rz__lead { margin: 0 0 8px; font-size: 16.5px; line-height: 1.6; color: #475569; }
.rz__section { margin-top: 36px; }
.rz__h2 { margin: 0 0 4px; font-size: 19px; font-weight: 700; letter-spacing: -0.015em; color: #0f172a; }
.rz__blurb { margin: 0 0 6px; font-size: 14.5px; line-height: 1.5; color: #64708a; }
.rz__list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; }
.rz__list li { padding: 13px 0; border-top: 1px solid rgba(15,23,42,0.09); }
.rz__list li:first-child { border-top: 0; }
.rz__list strong { display: block; font-size: 15.5px; font-weight: 650; color: #0f172a; margin-bottom: 3px; }
.rz__list span { font-size: 14.5px; line-height: 1.55; color: #475569; }
.rz__cta { margin-top: 40px; padding-top: 24px; border-top: 1px solid rgba(15,23,42,0.1); }
.rz__cta p { margin: 0 0 12px; font-size: 16px; font-weight: 600; }
.rz__btn { display: inline-block; padding: 12px 22px; background: #5546e0; color: #fff; font-weight: 650; font-size: 15px; text-decoration: none; }
.rz__btn:hover { background: #4433c7; }
@media print { .rz__cta { display: none; } .rz__sheet { border: 0; padding: 0; } }
`;
