// US states for the job search, shared by the Career Check form and the
// jobs API so both agree on what counts as a location with a state in it.

export const STATES: [string, string][] = [
  ["Alabama", "AL"], ["Alaska", "AK"], ["Arizona", "AZ"], ["Arkansas", "AR"], ["California", "CA"], ["Colorado", "CO"], ["Connecticut", "CT"], ["Delaware", "DE"],
  ["District of Columbia", "DC"], ["Florida", "FL"], ["Georgia", "GA"], ["Hawaii", "HI"], ["Idaho", "ID"], ["Illinois", "IL"], ["Indiana", "IN"], ["Iowa", "IA"],
  ["Kansas", "KS"], ["Kentucky", "KY"], ["Louisiana", "LA"], ["Maine", "ME"], ["Maryland", "MD"], ["Massachusetts", "MA"], ["Michigan", "MI"], ["Minnesota", "MN"],
  ["Mississippi", "MS"], ["Missouri", "MO"], ["Montana", "MT"], ["Nebraska", "NE"], ["Nevada", "NV"], ["New Hampshire", "NH"], ["New Jersey", "NJ"], ["New Mexico", "NM"],
  ["New York", "NY"], ["North Carolina", "NC"], ["North Dakota", "ND"], ["Ohio", "OH"], ["Oklahoma", "OK"], ["Oregon", "OR"], ["Pennsylvania", "PA"], ["Rhode Island", "RI"],
  ["South Carolina", "SC"], ["South Dakota", "SD"], ["Tennessee", "TN"], ["Texas", "TX"], ["Utah", "UT"], ["Vermont", "VT"], ["Virginia", "VA"], ["Washington", "WA"],
  ["West Virginia", "WV"], ["Wisconsin", "WI"], ["Wyoming", "WY"],
];

export const STATE_REQUIRED = "Add a state to search, such as Virginia or Reston, VA";

/** True when the text names a US state: a full name ("Virginia", "Reston, Virginia")
 *  or a code on its own, after a comma, or capitalized at the end ("VA", "Reston, VA", "Portland OR"). */
export function hasUsState(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t) return false;
  // A capitalized code at the end counts without a comma ("Portland OR"); a
  // lowercase one does not, because "in", "or" and "me" are ordinary words.
  const tail = text.trim().match(/\s([A-Z]{2})$/)?.[1];
  if (tail && STATES.some(([, code]) => code === tail)) return true;
  return STATES.some(([name, code]) => {
    const n = name.toLowerCase();
    const c = code.toLowerCase();
    return new RegExp(`(^|[\\s,])${n}($|[\\s,])`).test(t) || t === c || new RegExp(`,\\s*${c}\\s*$`).test(t);
  });
}
