// Per-section design metadata for the scrolling lesson pages: the banner
// image behind a section's title (with its credit, where the image needs
// one) and the "You will be able to..." objectives shown under it. Keyed by
// phase/entry, then by the section label as it appears in academy-content.ts.
// Only sections listed here get a banner image and an objectives box; the
// rest fall back to the branded gradient banner with no objectives.

export type LessonWidget = "triad" | "risk-matrix";

export interface LessonMeta {
  /** A background image for the section banner, served from /public. */
  bannerImage?: string;
  /** Attribution shown small on the banner, for an image whose licence asks for it. */
  bannerCredit?: string;
  /** "You will be able to" items: five per week, on the Overview only. Verb first, no commas, no periods. */
  objectives?: string[];
  /** Interactive widgets shown under the objectives box, in order. */
  interactive?: LessonWidget[];
}

const META: Record<string, Record<string, LessonMeta>> = {
  "phase-1/week-1": {
    Overview: {
      objectives: [
        "Name which part of the CIA triad a security problem hits",
        "Tell a vulnerability from a threat in a real ticket",
        "Rank risks by likelihood and impact so the worst gets fixed first",
        "Choose a control that keeps data private and unchanged",
        "Trace one incident from the weakness to the damage it caused",
      ],
      interactive: ["triad"],
    },
    Confidentiality: {
      bannerImage: "/academy-img/heroes/optics.jpg",
      bannerCredit: "INESC TEC, CC BY 3.0",
      interactive: ["triad"],
    },
    Integrity: {
      bannerImage: "/academy-img/heroes/code.jpg",
    },
    Availability: {
      bannerImage: "/academy-img/heroes/racks.jpg",
      bannerCredit: "NOIRLab/NSF/AURA/T. Slovinsky, CC BY 4.0",
    },
    Risk: {
      interactive: ["risk-matrix"],
    },
  },

  "phase-1/week-2": {
    Overview: {
      objectives: [
        "Tell encoding apart from encryption and hashing",
        "Decode a Base64 string such as a hidden PowerShell command",
        "Prove a downloaded file is untouched by checking its SHA-256 hash",
        "Walk a BitLocker recovery call from verification to documentation",
        "Tell brute force from password spraying in failed sign-ins",
      ],
    },
  },

  "phase-1/week-3": {
    Overview: {
      objectives: [
        "Read an IP address and mask to find its network",
        "Spot the bad address behind a network is down ticket",
        "Name the service behind the ports you meet most often",
        "Flag a remote control port between machines that should not talk",
        "Read an Nmap scan and filter a Wireshark capture",
      ],
    },
  },

  "phase-1/week-4": {
    Overview: {
      objectives: [
        "Tell authentication from authorization when access breaks",
        "Rank MFA methods from easy to phish to phishing resistant",
        "Handle a password reset call without skipping identity checks",
        "Read what an account can reach from its group memberships",
        "Pull failed sign-in evidence from the Security log",
      ],
    },
  },
};

export function lessonMeta(phaseSlug: string, entrySlug: string, label: string): LessonMeta | undefined {
  return META[`${phaseSlug}/${entrySlug}`]?.[label];
}

// A library of licensed photos, each graded to one dark-violet house tone by
// scripts/grade-banner-photos.py so they read as a set. Every tab draws a
// different one, so no two banners in a week repeat. The order interleaves
// subjects (optics, racks, code, keys, cables, chips...) so neighbouring tabs
// never land on two near-identical rack shots. Credits are carried where the
// licence asks for them (code.jpg is CC0 and needs none).
type Banner = { image: string; credit?: string };
const BANNER_LIBRARY: Banner[] = [
  { image: "/academy-img/heroes/optics.jpg", credit: "INESC TEC, CC BY 3.0" },
  { image: "/academy-img/heroes/racks.jpg", credit: "NOIRLab/NSF/AURA/T. Slovinsky, CC BY 4.0" },
  { image: "/academy-img/heroes/keys.jpg", credit: "The indian dev, CC BY-SA 4.0" },
  { image: "/academy-img/heroes/code.jpg" },
  { image: "/academy-img/heroes/patch2.jpg", credit: "Robert.Harker, CC BY-SA 3.0" },
  { image: "/academy-img/heroes/die.jpg", credit: "Pauli Rautakorpi, CC BY 2.0" },
  { image: "/academy-img/heroes/blades.jpg", credit: "devopstom, CC BY-SA 2.0" },
  { image: "/academy-img/heroes/keyboard.jpg", credit: "Shixart1985, CC BY 2.0" },
  { image: "/academy-img/heroes/patch.jpg", credit: "Robert.Harker, CC BY-SA 3.0" },
  { image: "/academy-img/heroes/chassis.jpg", credit: "Raysonho, CC BY-SA 3.0" },
  { image: "/academy-img/heroes/code2.jpg", credit: "Martin Vorel, CC BY-SA 4.0" },
  { image: "/academy-img/heroes/rack2.jpg", credit: "Rajagupta546, CC BY-SA 4.0" },
  { image: "/academy-img/heroes/aisle.jpg", credit: "Christopher Bowns, CC BY-SA 2.0" },
  { image: "/academy-img/heroes/rear.jpg", credit: "Robert.Harker, CC BY-SA 3.0" },
  { image: "/academy-img/heroes/platter.jpg", credit: "Alchemist-hp, CC BY-SA 3.0" },
  { image: "/academy-img/heroes/switches.jpg", credit: "Shixart1985, CC BY 2.0" },
];

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A distinct banner for a tab: the library is walked from a per-entry offset by
 *  the tab's index, so every tab in a week gets a different photo and different
 *  weeks start on different photos. With more tabs than the library has, it
 *  wraps, but no week has that many tabs. */
export function bannerForTab(phaseSlug: string, entrySlug: string, tabIndex: number): { image: string; credit?: string } {
  const n = BANNER_LIBRARY.length;
  const off = hashStr(`${phaseSlug}/${entrySlug}`) % n;
  const b = BANNER_LIBRARY[(off + Math.max(0, tabIndex)) % n];
  return { image: b.image, credit: b.credit };
}
