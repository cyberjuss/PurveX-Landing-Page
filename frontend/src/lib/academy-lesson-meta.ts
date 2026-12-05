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
  /** "You will be able to..." items, verb first, no level tags. */
  objectives?: string[];
  /** Interactive widgets shown under the objectives box, in order. */
  interactive?: LessonWidget[];
}

const META: Record<string, Record<string, LessonMeta>> = {
  "phase-1/week-1": {
    Overview: {
      objectives: [
        "Frame any security question as confidentiality, integrity or availability",
        "Tell a vulnerability, a threat and a risk apart, and see how the three combine",
        "Rank risks by likelihood and impact so the worst ones get fixed first",
      ],
      interactive: ["triad"],
    },
    Confidentiality: {
      bannerImage: "/academy-img/heroes/optics.jpg",
      bannerCredit: "INESC TEC, CC BY 3.0",
      objectives: [
        "Say what confidentiality protects, and why a leak is not the same as a loss",
        "Name the three controls that keep information confidential",
        "Spot when data is exposed while it travels across a network",
      ],
      interactive: ["triad"],
    },
    Integrity: {
      bannerImage: "/academy-img/heroes/code.jpg",
      objectives: [
        "Explain what integrity guarantees about a piece of data",
        "Recognise the signs that data has been tampered with",
        "Name a control that proves data was not changed",
      ],
    },
    Availability: {
      bannerImage: "/academy-img/heroes/racks.jpg",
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
      interactive: ["risk-matrix"],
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

  "phase-1/week-2": {
    Overview: {
      objectives: [
        "Tell encoding, encryption and hashing apart by who can reverse each one",
        "Use a hash to prove a file arrived intact, and symmetric keys from asymmetric",
        "Judge how exposed a password breach leaves you from how the passwords were stored",
      ],
    },
    "Encoding vs Encryption vs Hashing": {
      objectives: [
        "Recognise Base64, encryption and a hash on sight",
        "Decode a Base64 value, including a PowerShell -enc command",
        "Treat an encoded secret as exposed, not protected",
      ],
    },
    "Hashing and Integrity": {
      objectives: [
        "Use a SHA-256 hash to prove a file arrived intact",
        "Verify a hash against the vendor's own source, through a separate channel",
        "Say what a matching hash still cannot prove about a file",
      ],
    },
    "Encryption and Keys": {
      objectives: [
        "Tell symmetric from asymmetric encryption, and where each is used",
        "Walk a BitLocker recovery call through verify, match and document",
        "Spot the setup mistakes that leak encrypted data",
      ],
    },
    "Storing Passwords": {
      objectives: [
        "Explain why a salted, slow hash is the standard for stored passwords",
        "Judge how exposed a breach leaves you from how the passwords were stored",
        "Read failed sign-ins to tell brute force from password spraying",
      ],
    },
    "Tools You'll Use": {
      objectives: [
        "Decode and hash a value in CyberChef",
        "Hash a file and force a password reset from PowerShell",
      ],
    },
  },

  "phase-1/week-3": {
    Overview: {
      objectives: [
        "Break any network conversation into address, connection, port and protocol",
        "Read an IP and mask, the three-way handshake, and the ports behind common services",
        "Flag traffic worth a look: a remote-control port or a protocol from the wrong host",
      ],
    },
    "TCP/IP": {
      objectives: [
        "Split the job of IP, which addresses, from TCP, which delivers reliably",
        "Decide whether a broken capture is a routing problem or a connection one",
      ],
    },
    "IP Addresses and Subnets": {
      objectives: [
        "Read an IPv4 address and mask into its network and host parts",
        "Tell whether two addresses share a subnet or go through the gateway",
        "Spot a 169.254 or wrong-gateway address behind a 'network is down' ticket",
      ],
    },
    "Three-Way Handshake": {
      objectives: [
        "Put SYN, SYN-ACK and ACK in order and say what each confirms",
        "Read an unanswered SYN as a down host, a firewall or a scan",
      ],
    },
    "Common Ports": {
      objectives: [
        "Name the service behind the ports you will meet most often",
        "Watch for remote-control ports between machines with no reason to talk",
        "Resist reading more into a port number than it can prove",
      ],
    },
    Protocols: {
      objectives: [
        "Say what HTTP and HTTPS, DNS, DHCP and the mail protocols each do",
        "Use DNS logs as an early record of what a machine tried to reach",
        "Flag a protocol coming from a host that has no business speaking it",
      ],
    },
    "SSL/TLS": {
      objectives: [
        "Explain the two jobs TLS does for a connection",
        "Order the TCP handshake, the TLS handshake and the data that follows",
        "List what you can still see in an encrypted session, and what you cannot",
      ],
    },
    "Tools You Will Use": {
      objectives: [
        "Read open, closed and filtered from an Nmap scan",
        "Narrow a Wireshark capture with a display filter, loopback included",
        "Resolve a name to its address from PowerShell",
      ],
    },
  },

  "phase-1/week-4": {
    Overview: {
      objectives: [
        "Keep authentication, authorization and access control as three separate steps",
        "Rank MFA methods, apply least privilege, and read an account's reach from its groups",
        "Spot the access failures — IDOR, forced browsing — and point to the step that broke",
      ],
    },
    Authentication: {
      objectives: [
        "Sort a credential into something you know, have or are",
        "Rank MFA methods from phishable codes to phishing-resistant keys",
        "Run a reset or MFA-change call through verify, don't skip, and document",
      ],
    },
    Authorization: {
      objectives: [
        "Apply least privilege, need to know and separation of duties",
        "Read an account's reach from its group memberships",
        "Name the authorization failures an access review turns up",
      ],
    },
    "Broken Access Control": {
      objectives: [
        "Explain why the server must check every request and never trust the client",
        "Tell IDOR, forced browsing and parameter tampering apart",
        "Handle a user's report without reproducing it on the live system",
      ],
    },
    "Tools You'll Use": {
      objectives: [
        "Pull sign-in evidence from the Security log with Event Viewer",
        "Read and fix group membership in Active Directory from PowerShell",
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
