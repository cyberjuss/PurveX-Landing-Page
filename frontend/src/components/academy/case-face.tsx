"use client";

// The case lead has a face. The SOC personas (Noor, Riley and the rest) used
// to be a letter in a purple square, which reads as a placeholder rather than
// a colleague handing you work. This draws a flat portrait instead: shoulders,
// head, hair and the headset a Tier 2 lead wears on shift.
//
// Everything is derived from the name, so each persona looks like themselves
// across every case and nothing has to be authored per week. Colour comes from
// the academy tokens, so the portrait follows the theme like the rest of the
// console.

import "./case-face.css";

/** A small stable hash, so one name always draws the same face. */
function seed(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

/** Hair shapes, in the order the hash picks them. Each is drawn over the head
 *  circle at cx 32, cy 26, r 13. */
const HAIR = [
  // Cropped: a cap over the crown, hairline across the forehead.
  "M20 21a13 13 0 0 1 24 0Q32 23.4 20 21Z",
  // Tied back: the same cap with a bun behind the head.
  "M20 21a13 13 0 0 1 24 0Q32 23.4 20 21ZM45.2 21.6a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Z",
  // Shoulder length: the cap falls either side of the jaw.
  "M20 21a13 13 0 0 1 24 0Q32 23.4 20 21Zm-1 1.2h3.6v15.5H19Zm22.4 0H45v15.5h-3.6Z",
  // Volume: a fuller crown standing above the head.
  "M17.5 22a14.5 14.5 0 0 1 29 0Q32 24.4 17.5 22Z",
];

/** Skin is skin in either theme, so these are literal tones rather than a mix
 *  of the ink token, which would turn the face dark on a dark console. */
const SKIN = ["#f0c09a", "#c9875a", "#8a5635"];
const HAIR_TONE = ["#3b3344", "#241f2b", "#55382a", "#2f2838"];

export function CaseFace({ name, size = 56 }: { name: string; size?: number }) {
  const h = seed(name);

  return (
    <svg className="cf" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={name}>
      <rect className="cf__bg" width="64" height="64" />
      {/* Shoulders, clipped by the frame so the figure sits inside it. */}
      <path className="cf__body" d="M32 39.5c10.2 0 18.4 7.2 19.4 17.3V64H12.6v-7.2C13.6 46.7 21.8 39.5 32 39.5Z" />
      <circle cx="32" cy="26" r="13" fill={SKIN[h % SKIN.length]} />
      {/* Eyes and a short mouth: enough to read as a person, no more. */}
      <g fill="#2a2230" opacity="0.82">
        <circle cx="27.6" cy="27" r="1.5" />
        <circle cx="36.4" cy="27" r="1.5" />
      </g>
      <path d="M29.5 31.8q2.5 2 5 0" fill="none" stroke="#2a2230" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
      <path d={HAIR[h % HAIR.length]} fill={HAIR_TONE[(h >> 3) % HAIR_TONE.length]} />
      {/* Headset: a thin band over the crown and a cup on each ear. */}
      <path className="cf__gear" d="M20.5 27.5a11.5 11.5 0 0 1 23 0" fill="none" strokeWidth="2" strokeLinecap="round" />
      <rect className="cf__gear cf__gear--fill" x="17.6" y="25.5" width="4" height="7" />
      <rect className="cf__gear cf__gear--fill" x="42.4" y="25.5" width="4" height="7" />
      {/* Mic boom down towards the mouth. */}
      <path className="cf__gear" d="M19.6 32.5v3.4c0 1.8 1.6 2.8 3.4 2.8h2.4" fill="none" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Coach is software, so it gets a character rather than a person: the same
 *  frame and shoulders, a squared head and an aerial. Nothing here should be
 *  mistaken for one of the SOC leads. */
export function CoachFace({ size = 40 }: { size?: number }) {
  return (
    <svg className="cf cf--coach" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Coach">
      <rect className="cf__bg" width="64" height="64" />
      <path className="cf__body" d="M32 40c9.8 0 17.8 7 18.8 17V64H13.2v-7c1-10 9-17 18.8-17Z" />
      {/* Aerial. */}
      <path className="cf__shell" d="M32 15v-4" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle className="cf__shellfill" cx="32" cy="9.4" r="2.4" />
      {/* Squared head with a visor the eyes sit in. */}
      <rect className="cf__shellfill" x="18.5" y="15" width="27" height="24" />
      <rect className="cf__visor" x="22" y="21" width="20" height="11" />
      <g className="cf__eye">
        <circle cx="27.6" cy="26.5" r="2" />
        <circle cx="36.4" cy="26.5" r="2" />
      </g>
      {/* Ear plates, so it reads as built rather than drawn. */}
      <rect className="cf__shellfill" x="15.2" y="23" width="3" height="8" />
      <rect className="cf__shellfill" x="45.8" y="23" width="3" height="8" />
    </svg>
  );
}

/** The student. Their own face is not ours to invent, so this is the same
 *  figure with no features: a place for them in the thread, not a portrait. */
export function YouFace({ size = 40 }: { size?: number }) {
  return (
    <svg className="cf cf--you" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="You">
      <rect className="cf__bg" width="64" height="64" />
      <path className="cf__body" d="M32 39.5c10.2 0 18.4 7.2 19.4 17.3V64H12.6v-7.2C13.6 46.7 21.8 39.5 32 39.5Z" />
      <circle className="cf__plain" cx="32" cy="26" r="13" />
    </svg>
  );
}
