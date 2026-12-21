// A Phase 2 case is one markdown page: the briefing (.ad-brief), then the
// progress bar and the tickets (.ad-mission). The week shows the briefing and
// an Open case button; the SOC console shows the tickets. Both read the same
// authored file, so a case is still written in one place.

/** Where the SOC console lives for a week's case. */
export const caseHref = (phaseSlug: string, entrySlug: string) => `/range/${phaseSlug}/${entrySlug}/case`;

/** The briefing, and everything after it (progress bar and tickets). */
export function splitCase(md: string): { brief: string; tickets: string } {
  const at = md.indexOf('<div class="ad-progress">');
  if (at < 0) return { brief: "", tickets: md };
  return { brief: md.slice(0, at).trim(), tickets: md.slice(at) };
}

/** The SOC steps a ticket belongs to, in the order the console lists them. */
export type CaseStep = "hunt" | "triage" | "report";

export type CaseTicket = { id: string; title: string; step: CaseStep };

/**
 * The tickets in page order, read from the markdown (the page reshapes each
 * ticket's header once it draws, so the server's copy is the reliable one).
 * The capstone reports to someone ("Report to Tier 2"), a ticket answered from
 * what is on screen (data-hands-on="false") is a triage call, and the rest send
 * the student into the lab to hunt.
 */
export function caseTickets(md: string): CaseTicket[] {
  const out: CaseTicket[] = [];
  // class="ad-mission" or class="ad-mission ad-mission--capstone", never ad-mission__…
  const re = /<div class="ad-mission(?: [^"]*)?"([^>]*)>([\s\S]*?)(?=<div class="ad-mission[" ]|$)/g;
  for (const m of md.matchAll(re)) {
    const attrs = m[1];
    const body = m[2];
    const id = attrs.match(/data-id="([^"]+)"/)?.[1];
    if (!id) continue;
    const num = body.match(/<span class="ad-mission__num">([^<]*)<\/span>/)?.[1] ?? "";
    const title = (body.match(/<h4>([\s\S]*?)<\/h4>/)?.[1] ?? id).replace(/<[^>]+>/g, "").trim();
    const step: CaseStep = /Report to /.test(num) ? "report" : /data-hands-on="false"/.test(attrs) ? "triage" : "hunt";
    out.push({ id, title, step });
  }
  return out;
}

/** The case's headline facts, from the briefing and the first ticket's header. */
export function caseFacts(md: string): { title: string; ask: string; incident: string } {
  const { brief } = splitCase(md);
  const title = (brief.match(/<h3>([\s\S]*?)<\/h3>/)?.[1] ?? "").replace(/<[^>]+>/g, "").trim();
  const ask = (brief.match(/<p class="ad-brief__ask">([\s\S]*?)<\/p>/)?.[1] ?? "").replace(/<[^>]+>/g, "").trim();
  const num = md.match(/<span class="ad-mission__num">([^<]*)<\/span>/)?.[1] ?? "";
  const incident = num.match(/INC-\d+/)?.[0] ?? "";
  return { title, ask, incident };
}

/** A tab's slug, the same rule as slugify in academy-progress (a client module the server cannot call). */
export const tabSlug = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
