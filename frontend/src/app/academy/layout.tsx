import { headers } from "next/headers";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { phases } from "@/lib/academy-content";
import { AcademyShell } from "./academy-shell";
import "./academy-media.css";
import "./academy-goals.css";
import "./academy-findings.css";
import "./academy-missions.css";
import "./academy-lessons.css";
// Last: the SOC Center look across the portal, over everything above.
import "./range-theme.css";

export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  // Don't gate sign-in behind the class passcode. The shell shows sign-in first,
  // and only asks for the passcode after sign-in if the student is not unlocked.
  const unlocked = await isAcademyUnlocked();
  const nonce = (await headers()).get("x-nonce") || undefined;

  return (
    <>
      {/* The shell picks the theme up in an effect, which is after the first
          paint, so a student on dark used to get a full white flash on every
          load. A plain inline script runs while the HTML is still parsing,
          which is early enough. next/script would not be: it defaults to
          afterInteractive, and beforeInteractive only works in the root
          layout. Same storage key and same fallback as the shell. */}
      <script
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: `try{var s=localStorage.getItem("academy-theme");var t=s==="dark"||s==="light"?s:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.academyTheme=t;if(t==="dark"&&document.body)document.body.style.backgroundColor="#000000";}catch(e){}`,
        }}
      />
      <AcademyShell phases={phases} unlocked={unlocked}>
        {children}
      </AcademyShell>
    </>
  );
}
