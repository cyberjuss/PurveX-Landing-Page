// Per-section design metadata for the scrolling lesson pages: the banner
// image behind a section's title (with its credit, where the image needs
// one) and the "You will be able to..." objectives shown under it. Keyed by
// phase/entry, then by the section label as it appears in academy-content.ts.
// Only sections listed here get a banner image and an objectives box; the
// rest fall back to the branded gradient banner with no objectives.

export type LessonWidget = "triad";

export interface LessonMeta {
  /** A background image for the section banner, served from /public. */
  bannerImage?: string;
  /** Attribution shown small on the banner, for an image whose licence asks for it. */
  bannerCredit?: string;
  /** "You will be able to..." items, verb first, no level tags. */
  objectives?: string[];
  /** Interactive widgets shown under the objectives box, in order. */
  interactive?: LessonWidget[];
}

const META: Record<string, Record<string, LessonMeta>> = {
  "phase-1/week-1": {
    Overview: {
      objectives: [
        "See how confidentiality, integrity and availability frame every security problem",
        "Know what the rest of this week builds toward",
      ],
      interactive: ["triad"],
    },
    Confidentiality: {
      bannerImage: "/academy-img/cia-triad.png",
      bannerCredit: "John Manuel (JMK), CC BY 3.0",
      objectives: [
        "Say what confidentiality protects, and why a leak is not the same as a loss",
        "Name the three controls that keep information confidential",
        "Spot when data is exposed while it travels across a network",
      ],
      interactive: ["triad"],
    },
    Integrity: {
      objectives: [
        "Explain what integrity guarantees about a piece of data",
        "Recognise the signs that data has been tampered with",
        "Name a control that proves data was not changed",
      ],
    },
    Availability: {
      bannerImage: "/academy-img/server-racks.jpg",
      bannerCredit: "NOIRLab/NSF/AURA/T. Slovinsky, CC BY 4.0",
      objectives: [
        "Explain what availability means for a system people depend on",
        "Name the things that take a service offline",
        "Describe a control that keeps a service running through trouble",
      ],
    },
    Vulnerabilities: {
      objectives: [
        "Define a vulnerability in plain terms",
        "Tell a vulnerability apart from a threat",
        "Point to everyday weaknesses an attacker would use",
      ],
    },
    Threats: {
      objectives: [
        "Define a threat, and who or what poses one",
        "Tell threats apart from the weaknesses they exploit",
        "Name the common categories of threat an analyst watches for",
      ],
    },
    Risk: {
      objectives: [
        "Explain how likelihood and impact combine into risk",
        "Rank risks so the worst ones get attention first",
        "Say why risk, not fear, drives a security decision",
      ],
    },
    "How It All Connects": {
      objectives: [
        "See how the six ideas of this week fit together",
        "Trace a single incident across all of them",
      ],
    },
    "Tools You'll Use": {
      objectives: [
        "Recognise the core tools an analyst reaches for",
        "Know what job each tool does",
      ],
    },
  },
};

export function lessonMeta(phaseSlug: string, entrySlug: string, label: string): LessonMeta | undefined {
  return META[`${phaseSlug}/${entrySlug}`]?.[label];
}
