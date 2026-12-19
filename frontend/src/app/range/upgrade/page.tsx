"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Bot, CalendarClock, Check, Cloud, Loader2, Monitor, Radio, RotateCcw, ShieldCheck, Star, type LucideIcon } from "lucide-react";
import { AuthHeading, AuthMinimal } from "@/components/auth/auth-minimal";
import { academyFetch } from "@/lib/academy-client";
import { getCurrentUser } from "@/lib/portal-auth";
import type { User } from "@supabase/supabase-js";

// Deliberately a real route under /range rather than a page under /academy.
// next.config.ts rewrites /range/:path* to /academy/:path*, and everything
// under /academy renders inside AcademyShell, which asks for a class
// passcode before it shows anything. Someone who wants to pay us $49 should
// not have to find an instructor first -- a real route wins over the
// rewrite (same trick as /range/join) and skips that gate entirely.

// Only the build-time copy. /academy/api/plan serves the same links read at
// request time, and those win -- see the route for why. Two links, same
// price: one carries a 3-day trial, the other charges right away for anyone
// who already decided and would rather not wait three days to know the card
// works.
const BUILT_IN_LINK_URL = process.env.NEXT_PUBLIC_STRIPE_RANGE_PRO_LINK_URL || "";
const BUILT_IN_DIRECT_LINK_URL = process.env.NEXT_PUBLIC_STRIPE_RANGE_PRO_LINK_URL_DIRECT || "";
// Annual plan ($29/mo billed yearly). Its own Payment Link so an annual pick
// never charges the monthly price. When unset, annual checkout shows the
// "not configured" notice rather than falling back to the monthly link.
const BUILT_IN_ANNUAL_LINK_URL = process.env.NEXT_PUBLIC_STRIPE_RANGE_PRO_ANNUAL_LINK_URL || "";

// The two plans side by side, in the same words and the same look as the
// training page's pricing cards (Explore and Pro). Keep the two in step.
const FREE_PERKS = [
  "Every lesson, including each new phase",
  "The whole Ticket Queue and every challenge",
  "Your readiness score from day one",
  "The Range Discord community",
  "No card and no trial clock",
];
const PRO_PERKS = [
  "A cloud lab in a browser tab, with a Windows domain built for you",
  "An AI Coach that reads your lab and never hands you the answer",
  "Resume check and job match",
  "Scored mock interviews",
  "A portfolio any employer can verify",
  "Private Pro channels in the Discord",
];
// The limits, as the training page's METERS shows them. A dash is "not on this plan".
const METERS: { Icon: LucideIcon; label: string; values: [string, string] }[] = [
  { Icon: BookOpen, label: "Lessons and challenges", values: ["All", "All"] },
  { Icon: Monitor, label: "Lab on your own PC", values: ["Unlimited", "Unlimited"] },
  { Icon: Cloud, label: "Cloud lab hours / week", values: ["—", "20"] },
  { Icon: Bot, label: "AI Coach messages / day", values: ["—", "20"] },
  { Icon: Radio, label: "Live shift", values: ["—", "Weekly"] },
];

// The questions people ask right before they pay.
const FAQ: { q: string; a: string }[] = [
  { q: "What happens after the 3 days?", a: "Your card is charged for the plan you picked, monthly or yearly. Cancel before the trial ends and you pay nothing." },
  { q: "How do I cancel?", a: "From Manage billing on this page, in one click. Pro stays open until the end of the period you paid for." },
  { q: "I'm on a Mac. Does that matter?", a: "The free lab runs on a Windows PC. Pro's cloud lab runs in a browser tab, so it works on a Mac, a Chromebook or a work laptop." },
];

const ASSURANCES: { Icon: LucideIcon; text: string }[] = [
  { Icon: CalendarClock, text: "No charge for 3 days" },
  { Icon: RotateCcw, text: "Cancel in one click" },
  { Icon: ShieldCheck, text: "Secure checkout by Stripe" },
];

type Plan = {
  plan: "free" | "pro";
  source: string;
  until: string | null;
  canceled: boolean;
  checkoutUrl?: string;
  directCheckoutUrl?: string;
  annualCheckoutUrl?: string;
};

function UpgradeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Set by the Get Pro button on the pricing page, and carried back through
  // signup. It means "this person already read the price and the perks and
  // pressed buy" -- so send them straight to Stripe instead of showing the
  // same offer a second time with another button on it.
  //
  // Links from inside the product (the passcode screen, the Coach lock, the
  // lab setup note) deliberately leave it off: those are text links next to
  // other content, and throwing someone at a payment page from one with no
  // price on screen first would be a nasty surprise.
  const straightToCheckout = searchParams?.get("checkout") === "1";
  // Carried the same way as checkout=1: a click from the pricing page's
  // smaller "skip the trial" link, saying which Payment Link to send a
  // decisive buyer straight to. Both buttons below offer the same choice to
  // anyone who lands here without it.
  const skipTrial = searchParams?.get("trial") === "0";
  // The pricing page's Annual toggle sends plan=annual, so checkout uses the
  // annual Payment Link and the offer screen reads annually.
  const annual = searchParams?.get("plan") === "annual";
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [plan, setPlan] = useState<Plan | null>(null);
  // Which button is mid-click, so only the one actually pressed shows the
  // spinner -- a shared busy flag would freeze both at once from one click.
  const [pending, setPending] = useState<"trial" | "direct" | null>(null);
  const [error, setError] = useState("");
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingError, setBillingError] = useState("");
  // The disabled prop only lands on the next render, so a fast double-click
  // can fire this twice and open two checkout tabs.
  const busyRef = useRef(false);

  // Stripe hosts the whole thing: change the card, read a receipt, cancel. The
  // session is single use and short lived, so it is minted per click rather
  // than held in state.
  const openBilling = useCallback(async () => {
    setBillingBusy(true);
    setBillingError("");
    try {
      const res = await academyFetch("/academy/api/billing-portal", { method: "POST" });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Could not open billing.");
      window.location.href = data.url;
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Could not open billing.");
      setBillingBusy(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then(async (u) => {
      if (cancelled) return;
      if (!u) {
        // Sign-up, not sign-in. "Get Pro" is an acquisition button: most
        // people arriving here have never had an account, and greeting them
        // with "Welcome back" asks for a password they never set. The signup
        // screen carries its own "Sign in" link for everyone else.
        const back = straightToCheckout ? `/range/upgrade?checkout=1${skipTrial ? "&trial=0" : ""}${annual ? "&plan=annual" : ""}` : "/range/upgrade";
        router.replace(`/account/signup?next=${encodeURIComponent(back)}`);
        return;
      }
      setUser(u);
      const res = await academyFetch("/academy/api/plan", { cache: "no-store" }).catch(() => null);
      if (!cancelled && res?.ok) setPlan((await res.json()) as Plan);
      else if (!cancelled) setPlan({ plan: "free", source: "none", until: null, canceled: false });
    });
    return () => {
      cancelled = true;
    };
  }, [router, straightToCheckout, skipTrial, annual]);

  // The plan shown and bought on this screen. Starts from the URL intent
  // (plan=annual) and the toggle lets someone who landed here directly switch.
  const [wantAnnual, setWantAnnual] = useState(annual);
  const annualLinkUrl = plan?.annualCheckoutUrl || BUILT_IN_ANNUAL_LINK_URL;
  const trialLinkUrl = wantAnnual ? annualLinkUrl : plan?.checkoutUrl || BUILT_IN_LINK_URL;
  const directLinkUrl = wantAnnual ? annualLinkUrl : plan?.directCheckoutUrl || BUILT_IN_DIRECT_LINK_URL;

  // Leaves the page, so it sets no state of its own -- which is also what
  // lets the auto-redirect effect below call it without setting state in an
  // effect. Only the button needs a pending look, and it does that itself.
  const goToStripe = useCallback(
    (linkUrl: string) => {
      if (!user || busyRef.current || !linkUrl) return;
      busyRef.current = true;
      // client_reference_id is how the Stripe webhook knows which account to
      // grant Pro to -- without it the payment lands with nobody attached.
      const url = new URL(linkUrl);
      url.searchParams.set("client_reference_id", user.id);
      if (user.email) url.searchParams.set("prefilled_email", user.email);
      window.location.href = url.toString();
    },
    [user]
  );

  const checkout = useCallback(
    (which: "trial" | "direct") => {
      if (!user || busyRef.current) return;
      const linkUrl = which === "trial" ? trialLinkUrl : directLinkUrl;
      if (!linkUrl) {
        setError("Checkout is not configured yet. Email support@purvex.io and we will set you up.");
        return;
      }
      setPending(which);
      goToStripe(linkUrl);
    },
    [user, trialLinkUrl, directLinkUrl, goToStripe]
  );

  // Pressed Get Pro (or its skip-the-trial twin), then made an account:
  // carry on to Stripe rather than landing them back on an offer they
  // already accepted. Waits for `plan` so an existing subscriber is never
  // sent to buy a second one, and falls through to the offer screen when
  // checkout is not configured, instead of leaving someone on a spinner that
  // never resolves.
  // Auto-redirect follows the URL intent only (fixed on arrival), never the
  // toggle, so flipping the plan on this screen can never fire a charge.
  const autoLinkUrl = annual
    ? annualLinkUrl
    : skipTrial
      ? plan?.directCheckoutUrl || BUILT_IN_DIRECT_LINK_URL
      : plan?.checkoutUrl || BUILT_IN_LINK_URL;
  const autoCheckout = straightToCheckout && Boolean(autoLinkUrl);
  useEffect(() => {
    if (user && plan?.plan === "free" && autoCheckout) goToStripe(autoLinkUrl);
  }, [user, plan, autoCheckout, autoLinkUrl, goToStripe]);

  if (user === undefined || !plan || (plan.plan === "free" && autoCheckout)) {
    return (
      <AuthMinimal product="Range">
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          {plan?.plan === "free" && autoCheckout ? "Taking you to checkout..." : null}
        </div>
      </AuthMinimal>
    );
  }

  if (plan.plan === "pro") {
    const until = plan.until ? new Date(plan.until).toLocaleDateString(undefined, { dateStyle: "long" }) : null;
    return (
      <AuthMinimal product="Range">
        <AuthHeading
          sub={
            plan.source === "class"
              ? "Your school covers your seat. Everything in Pro is already open to you."
              : plan.canceled && until
                ? `You have cancelled, so this will not renew. Pro stays open until ${until}.`
                : until
                  ? `Your next payment is ${until}.`
                  : "Everything in Pro is already open to you."
          }
        >
          You are on Pro
        </AuthHeading>
        <Link href="/range" className="am-primary mt-7">
          Open Range
        </Link>
        {/* Only for a subscription they pay for themselves. A class seat and a
            comped account have no bill of their own to manage, and offering a
            portal that cannot open is worse than not offering one. */}
        {plan.source === "subscription" && (
          <>
            <button type="button" className="am-legal mt-4 underline underline-offset-4" onClick={openBilling} disabled={billingBusy}>
              {billingBusy ? "Opening billing…" : "Manage billing or cancel"}
            </button>
            {billingError && <p className="am-legal !text-left mt-2 text-red-600">{billingError}</p>}
          </>
        )}
      </AuthMinimal>
    );
  }

  return (
    <AuthMinimal product="Range" maxWidth={940}>
      <div className="up">
        <header className="up-head">
          <p className="up-kicker">Range Pro</p>
          <h1>Start free · go Pro when you want the job</h1>
          <p>Every lesson in the Range stays free. Pro adds the cloud lab, the Coach and the proof employers ask for.</p>
        </header>

        <div className="up-bill" role="group" aria-label="Billing period">
          <button type="button" className={`up-bill__opt${!wantAnnual ? " is-on" : ""}`} onClick={() => setWantAnnual(false)} aria-pressed={!wantAnnual}>
            Monthly
          </button>
          <button type="button" className={`up-bill__opt${wantAnnual ? " is-on" : ""}`} onClick={() => setWantAnnual(true)} aria-pressed={wantAnnual}>
            Annual <span className="up-bill__save">Save 40%</span>
          </button>
        </div>

        {/* Free and Pro side by side, so the jump is plain. Pro first on a phone. */}
        <ul className="up-tiers">
          <li className="is-featured">
            <em className="up-tier__flag">Most popular</em>
            <div className="up-tier__top">
              <strong>Pro</strong>
              <p className="up-tier__for">The shortest road from learning this to being hired for it</p>
              <p className="up-tier__price">
                {wantAnnual && <span className="up-tier__was">$49</span>}
                {wantAnnual ? "$29" : "$49"}
                <i>/month</i>
              </p>
              <p className="up-tier__bill">
                {wantAnnual ? "$348 billed yearly after 3 free days · save $240 a year" : "Billed monthly after 3 free days"}
              </p>
              <button type="button" onClick={() => checkout("trial")} disabled={pending !== null} className="up-tier__cta">
                {pending === "trial" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Opening checkout...
                  </>
                ) : (
                  <>
                    Start your 3-day free trial <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
              {/* The same purchase, for someone who already decided and would
                  rather not wait three days to know the card works. Only shown
                  when the second link actually exists, so a misconfigured env
                  never offers a button that 503s. */}
              {directLinkUrl ? (
                <button type="button" onClick={() => checkout("direct")} disabled={pending !== null} className="up-tier__secondary">
                  {pending === "direct" ? "Opening checkout…" : `Skip the trial, pay ${wantAnnual ? "$348" : "$49"} now`}
                </button>
              ) : null}
              {error ? (
                <p className="mt-3 text-sm font-medium text-[#d92d20]" role="alert">
                  {error}
                </p>
              ) : null}
              <Meters col={1} />
            </div>
            <div className="up-tier__body">
              <p className="up-tier__head">Everything in Explore, plus:</p>
              <ul className="up-tier__list">
                {PRO_PERKS.map((p) => (
                  <li key={p}>
                    <Check size={15} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </li>

          <li>
            <div className="up-tier__top">
              <strong>Explore</strong>
              <p className="up-tier__for">Learn the job at your own pace, free for as long as you want</p>
              <p className="up-tier__price">
                $0<i>/month</i>
              </p>
              <p className="up-tier__bill">No card needed</p>
              <Link href="/range" className="up-tier__cta">
                Keep using the Range free <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <span className="up-tier__secondary" aria-hidden="true" />
              <Meters col={0} />
            </div>
            <div className="up-tier__body">
              <p className="up-tier__head">Key features:</p>
              <ul className="up-tier__list">
                {FREE_PERKS.map((p) => (
                  <li key={p}>
                    <Check size={15} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        </ul>

        <ul className="up-assure">
          {ASSURANCES.map(({ Icon, text }) => (
            <li key={text}>
              <Icon size={15} aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>

        {/* One voice from someone who has run cohorts on it. */}
        <figure className="up-review">
          <p className="up-review__count">
            <b>50+</b> analysts trained
          </p>
          <span className="up-review__stars" aria-label="5 out of 5 stars">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={15} fill="currentColor" strokeWidth={0} />
            ))}
          </span>
          <blockquote>
            &ldquo;Hands down one of the best services. Our students now work in tech, running their own SOC projects thanks to real hands-on experience.&rdquo;
          </blockquote>
          <figcaption>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kenneth.jpg" alt="" />
            <span>
              <strong>Kenneth Ellington</strong>
              Coach and instructor, Ellington Cyber Academy
            </span>
          </figcaption>
        </figure>

        <section className="up-faq" aria-label="Before you start">
          <h2>Before you start</h2>
          {FAQ.map((f) => (
            <details key={f.q} name="up-faq">
              <summary>
                {f.q}
                <span aria-hidden="true">+</span>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        {/* Which account is about to be charged belongs with the decision. */}
        <p className="up-who">
          Signed in as <b>{user?.email}</b>
        </p>
      </div>

      <style>{UP_CSS}</style>
    </AuthMinimal>
  );
}

// The training page's pricing look (square cards, purple flag, meters),
// scoped to this page. AuthMinimal does not carry the marketing chrome's
// variables, so they are set on .up.
const UP_CSS = `
.up { --border: #e6eaf2; --border-strong: #d6dcea; --ink: #10192e; --ink-soft: #3f4a63; --muted: #64708a; --accent: #6a5cff; --accent-deep: #5546e0; --accent-soft: #eef0ff; --display: var(--font-space-grotesk), system-ui, sans-serif; --grad: linear-gradient(135deg, #7b6dff 0%, #5546e0 55%, #4a3bd4 100%); color: var(--ink) }
.up-head { text-align: center; max-width: 620px; margin: 0 auto }
.up-kicker { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--accent-deep) }
.up-head h1 { margin: 10px 0 0; font-family: var(--display); font-size: clamp(1.9rem, 4vw, 2.6rem); font-weight: 700; letter-spacing: -.025em; line-height: 1.1; text-wrap: balance }
.up-head p:last-child { margin: 14px 0 0; font-size: 1rem; line-height: 1.55; color: var(--muted); text-wrap: balance }
.up-bill { width: fit-content; margin: 28px auto 34px; display: flex; gap: 4px; padding: 4px; background: var(--accent-soft); border: 1px solid rgba(106,92,255,.18) }
.up-bill__opt { display: inline-flex; align-items: center; gap: 9px; padding: 10px 20px; border: 0; background: none; font-family: var(--display); font-weight: 650; font-size: .94rem; color: var(--ink-soft); cursor: pointer; transition: background .2s, color .2s }
.up-bill__opt.is-on { background: #fff; color: var(--ink); box-shadow: 0 2px 6px -1px rgba(16,8,64,.18) }
.up-bill__save { padding: 2px 8px; background: #0a7d55; color: #fff; font-size: .64rem; font-weight: 800; letter-spacing: .05em; text-transform: uppercase }
.up-tiers { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: stretch }
.up-tiers > li { position: relative; display: flex; flex-direction: column; background: #fff; border: 1px solid var(--border-strong) }
.up-tiers > li.is-featured { order: 2; border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 26px 52px -34px rgba(42,34,128,.45) }
.up-tiers > li:not(.is-featured) { order: 1 }
.up-tier__flag { position: absolute; top: -1px; right: 22px; transform: translateY(-50%); padding: 4px 10px; background: var(--accent); color: #fff; font-style: normal; font-size: .62rem; font-weight: 700; letter-spacing: .07em; text-transform: uppercase }
.up-tier__top { display: flex; flex-direction: column; padding: 30px 28px 26px; border-bottom: 1px solid var(--border) }
.up-tier__top strong { display: block; font-family: var(--display); font-size: 1.5rem; font-weight: 700; letter-spacing: -.02em }
.up-tiers > li.is-featured .up-tier__top strong { color: var(--accent-deep) }
.up-tier__for { margin: 8px 0 0; min-height: 2.9em; font-size: .92rem; line-height: 1.45; color: var(--muted); text-wrap: balance }
.up-tier__price { display: flex; align-items: baseline; gap: 6px; margin: 22px 0 0; font-family: var(--display); font-size: clamp(2.1rem, 3.2vw, 2.7rem); font-weight: 700; letter-spacing: -.03em; line-height: 1 }
.up-tier__price i { font-style: normal; font-size: .84rem; font-weight: 600; letter-spacing: 0; color: var(--muted) }
.up-tier__was { align-self: center; font-size: 1.3rem; font-weight: 600; color: var(--muted); text-decoration: line-through; text-decoration-color: rgba(16,25,46,.45) }
.up-tier__bill { margin: 10px 0 0; min-height: 1.3em; font-size: .82rem; font-weight: 700; color: var(--muted) }
.up-tiers > li.is-featured .up-tier__bill { color: #0a7d55 }
.up-tier__cta { display: inline-flex; align-items: center; justify-content: center; gap: 8px; margin-top: 22px; padding: 13px 18px; font-size: .94rem; font-weight: 650; text-decoration: none; border: 1px solid var(--border-strong); background: #fff; color: var(--ink); cursor: pointer; transition: gap .25s }
.up-tier__cta:hover { gap: 12px }
.up-tier__cta:disabled { opacity: .7; cursor: default }
.up-tiers > li.is-featured .up-tier__cta { background: var(--grad); background-color: var(--accent); border-color: var(--accent); color: #fff; box-shadow: 0 14px 30px -14px rgba(85,70,224,.6) }
.up-tier__secondary { display: flex; justify-content: center; min-height: 1.3em; margin-top: 8px; padding: 0; border: 0; background: none; font-size: .8rem; font-weight: 600; color: var(--muted); text-decoration: underline; text-underline-offset: 3px; cursor: pointer }
span.up-tier__secondary { cursor: default }
.up-tier__secondary:hover { color: var(--ink) }
.up-meters { margin: 14px 0 0; padding-top: 18px; border-top: 1px dashed var(--border); display: grid; gap: 13px }
.up-meters > div { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.up-meters dt { display: flex; align-items: center; gap: 10px; font-size: .9rem; color: var(--ink-soft) }
.up-meters dt svg { flex: none; color: var(--accent-deep) }
.up-meters dd { margin: 0; font-family: var(--display); font-size: .92rem; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap }
.up-meters .is-off dt, .up-meters .is-off dd { color: var(--muted); opacity: .6 }
.up-meters .is-off dt svg { color: var(--muted) }
.up-tier__body { flex: 1; padding: 24px 28px 30px; background: #fbfbfe }
.up-tier__head { margin: 0 0 14px; font-size: .88rem; font-weight: 600; color: var(--muted) }
.up-tier__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px }
.up-tier__list li { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: start; font-size: .92rem; line-height: 1.45 }
.up-tier__list svg { margin-top: 3px; color: var(--accent-deep) }
.up-assure { list-style: none; margin: 22px 0 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 26px; font-size: .86rem; color: var(--muted) }
.up-assure li { display: inline-flex; align-items: center; gap: 8px }
.up-assure svg { color: var(--accent-deep) }
.up-review { margin: 56px auto 0; max-width: 680px; padding: 28px 30px; background: #fff; border: 1px solid var(--border-strong); border-left: 3px solid var(--accent); text-align: left }
.up-review__count { margin: 0 0 12px; font-size: .8rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--muted) }
.up-review__count b { font-family: var(--display); font-size: 1rem; letter-spacing: 0; color: var(--accent-deep) }
.up-review__stars { display: inline-flex; gap: 2px; color: #f5a524 }
.up-review blockquote { margin: 10px 0 0; font-family: var(--display); font-size: 1.12rem; font-weight: 500; line-height: 1.5; letter-spacing: -.01em }
.up-review figcaption { display: flex; align-items: center; gap: 12px; margin-top: 18px; font-size: .86rem; color: var(--muted) }
.up-review figcaption img { width: 40px; height: 40px; object-fit: cover; border-radius: 999px }
.up-review figcaption strong { display: block; font-weight: 650; color: var(--ink) }
.up-faq { margin: 48px auto 0; max-width: 680px }
.up-faq h2 { margin: 0 0 8px; font-family: var(--display); font-size: 1.35rem; font-weight: 700; letter-spacing: -.02em }
.up-faq details { border-bottom: 1px solid var(--border) }
.up-faq summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 0; list-style: none; cursor: pointer; font-weight: 650; font-size: .98rem }
.up-faq summary::-webkit-details-marker { display: none }
.up-faq summary span { font-size: 1.25rem; line-height: 1; color: var(--accent-deep); transition: transform .2s }
.up-faq details[open] summary span { transform: rotate(45deg) }
.up-faq details p { margin: 0 0 16px; font-size: .92rem; line-height: 1.6; color: var(--ink-soft) }
.up-who { margin: 36px 0 0; text-align: center; font-size: .84rem; color: var(--muted) }
.up-who b { font-weight: 600; color: var(--ink-soft) }
@media (max-width: 760px) {
  .up-tiers { grid-template-columns: 1fr; gap: 26px }
  .up-tiers > li.is-featured { order: 1 }
  .up-tiers > li:not(.is-featured) { order: 2 }
}
`;

function Meters({ col }: { col: 0 | 1 }) {
  return (
    <dl className="up-meters">
      {METERS.map(({ Icon, label, values }) => (
        <div key={label} className={values[col] === "—" ? "is-off" : ""}>
          <dt>
            <Icon size={16} aria-hidden="true" />
            {label}
          </dt>
          <dd>{values[col]}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function RangeUpgradePage() {
  return (
    <Suspense
      fallback={
        <AuthMinimal product="Range">
          <div className="min-h-[200px]" />
        </AuthMinimal>
      }
    >
      <UpgradeContent />
    </Suspense>
  );
}
