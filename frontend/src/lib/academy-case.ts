// A Phase 2 case is one markdown page: the briefing (.ad-brief), then the
// progress bar and the tickets. The week shows the briefing and an Open case
// button that takes the student into the SOC Center case console.

/** Where the SOC Center case console lives for a week's case. */
export const caseHref = (phaseSlug: string, entrySlug: string) => `/range/${phaseSlug}/${entrySlug}/case`;

/** The briefing, and everything after it (progress bar and tickets). */
export function splitCase(md: string): { brief: string; tickets: string } {
  const at = md.indexOf('<div class="ad-progress">');
  if (at < 0) return { brief: "", tickets: md };
  return { brief: md.slice(0, at).trim(), tickets: md.slice(at) };
}

/** A tab's slug, the same rule as slugify in academy-progress (a client module the server cannot call). */
export const tabSlug = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
