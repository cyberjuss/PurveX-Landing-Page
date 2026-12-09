import type { Metadata } from "next";
import Link from "next/link";
import { CHECKLIST_EVENTS } from "@/lib/soc-checklist";

const title = "SOC Analyst Starter Checklist — 15 Windows Event IDs";
const description =
  "The 15 Windows Security event IDs every SOC analyst should know on day one — what each one means and why it matters. A free PurveX resource.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resources/soc-starter-checklist" },
  openGraph: { title, description },
  twitter: { title, description },
};

const EVENTS = CHECKLIST_EVENTS;

export default function SocStarterChecklist() {
  return (
    <main className="rz">
      <article className="rz__sheet">
        <p className="rz__kicker">PurveX · Free resource</p>
        <h1 className="rz__title">The SOC Analyst Starter Checklist</h1>
        <p className="rz__lead">
          The 15 Windows Security event IDs every analyst should recognize on day one — what each one means and why it
          matters. Keep it next to your SIEM.
        </p>

        <ol className="rz__list">
          {EVENTS.map((e) => (
            <li key={e.id}>
              <code className="rz__id">{e.id}</code>
              <div>
                <strong>{e.name}</strong>
                <span>{e.why}</span>
              </div>
            </li>
          ))}
        </ol>

        <div className="rz__cta">
          <p>Want to practice spotting these in a real environment?</p>
          <Link href="/get-purvex" className="rz__btn">Start training on the Range</Link>
        </div>
      </article>
      <style>{RZ_CSS}</style>
    </main>
  );
}

const RZ_CSS = `
.rz { max-width: 820px; margin: 0 auto; padding: 56px 20px 80px; color: #0f172a; font-family: var(--font-space-grotesk, system-ui, sans-serif); }
.rz__sheet { border: 1px solid rgba(15,23,42,0.1); border-left: 3px solid #5546e0; padding: 36px 34px 40px; background: #fff; }
.rz__kicker { margin: 0 0 10px; font-family: ui-monospace, monospace; font-size: 12.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #5546e0; }
.rz__title { margin: 0 0 12px; font-size: clamp(28px, 5vw, 40px); font-weight: 650; letter-spacing: -0.02em; line-height: 1.08; }
.rz__lead { margin: 0 0 28px; font-size: 16.5px; line-height: 1.6; color: #475569; }
.rz__list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.rz__list li { display: grid; grid-template-columns: minmax(84px, max-content) 1fr; gap: 16px; padding: 14px 0; border-top: 1px solid rgba(15,23,42,0.09); }
.rz__list li:first-child { border-top: 0; }
.rz__id { align-self: start; font-family: ui-monospace, monospace; font-size: 14px; font-weight: 700; color: #5546e0; background: color-mix(in srgb, #5546e0 7%, transparent); padding: 3px 8px; white-space: nowrap; }
.rz__list strong { display: block; font-size: 16px; font-weight: 650; margin-bottom: 2px; }
.rz__list span { font-size: 15px; line-height: 1.5; color: #475569; }
.rz__cta { margin-top: 32px; padding-top: 24px; border-top: 1px solid rgba(15,23,42,0.1); }
.rz__cta p { margin: 0 0 12px; font-size: 16px; font-weight: 600; }
.rz__btn { display: inline-block; padding: 12px 22px; background: #5546e0; color: #fff; font-weight: 650; font-size: 15px; text-decoration: none; }
.rz__btn:hover { background: #4433c7; }
@media print { .rz__cta { display: none; } .rz__sheet { border: 0; padding: 0; } }
`;
