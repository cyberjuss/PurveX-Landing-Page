"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CalendarClock, Check, Loader2, RotateCcw, ShieldCheck, Star, type LucideIcon } from "lucide-react";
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

// The two plans side by side, in the same words as the training page's
// pricing cards (Explore and Pro). Keep the three in step.
const FREE_PERKS = [
  "Every lesson, including each new phase",
  "The whole Ticket Queue and every challenge",
  "A new case at The Desk every day",
  "Your readiness score and rank",
  "The Range Discord community",
];
const PRO_PERKS = [
  "A cloud lab in a browser tab, with a Windows domain built for you",
  "An AI Coach that reads your lab and never hands you the answer",
  "A live shift each week, with incidents firing into your lab",
  "Resume check, job match and scored mock interviews",
  "A portfolio any employer can verify",
  "Private Pro channels in the Discord",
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
      <div className="text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5546e0]">Range Pro</p>
        <AuthHeading sub="Every lesson in the Range stays free. Pro is for when you want the job.">Get Range Pro</AuthHeading>

        {/* Monthly / Annual toggle. */}
        <div className="mx-auto mt-6 inline-flex rounded-full border border-[#e6e7ee] bg-[#f4f3fb] p-1" role="group" aria-label="Billing period">
          <button
            type="button"
            onClick={() => setWantAnnual(false)}
            aria-pressed={!wantAnnual}
            className={`rounded-full px-6 py-2 text-sm font-semibold transition ${!wantAnnual ? "bg-white text-[#10192e] shadow-sm" : "text-slate-500 hover:text-[#10192e]"}`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setWantAnnual(true)}
            aria-pressed={wantAnnual}
            className={`inline-flex items-center gap-2 rounded-full px-6 py-2 text-sm font-semibold transition ${wantAnnual ? "bg-white text-[#10192e] shadow-sm" : "text-slate-500 hover:text-[#10192e]"}`}
          >
            Annual
            <span className="rounded-full bg-[#0a7d55] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white">Save 40%</span>
          </button>
        </div>
      </div>

      {/* Free and Pro side by side, so the jump is plain. Pro first on a phone. */}
      <div className="mt-8 grid items-stretch gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="order-2 flex flex-col rounded-3xl border border-[#e6e7ee] bg-white p-7 md:order-1">
          <p className="text-sm font-semibold text-[#10192e]">Explore</p>
          <p className="mt-1 text-[0.86rem] text-slate-500">Learn the job at your own pace</p>
          <div className="mt-5 flex items-end gap-2">
            <span className="text-[2.8rem] font-bold leading-none tracking-tight text-[#10192e]">$0</span>
            <span className="whitespace-nowrap pb-1 text-sm font-medium text-slate-500">forever</span>
          </div>
          <p className="mt-2 text-[0.84rem] text-slate-500">Your lab runs free on your own Windows PC</p>
          <ul className="mt-6 flex-1 space-y-3">
            {FREE_PERKS.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-[0.9rem] leading-snug text-[#39415a]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
          <Link href="/range" className="am-secondary mt-7">
            Keep using the Range free
          </Link>
        </div>

        <div className="order-1 flex flex-col overflow-hidden rounded-3xl border-2 border-[#6a5cff] bg-white shadow-[0_30px_60px_-36px_rgba(85,70,224,0.45)] md:order-2">
          <div className="bg-gradient-to-br from-[#f6f4ff] via-[#faf9ff] to-white px-7 pb-6 pt-7">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#10192e]">Pro · {wantAnnual ? "Annual" : "Monthly"}</p>
              <span className="rounded-full bg-[#e9e5ff] px-2.5 py-0.5 text-xs font-semibold text-[#5546e0]">3 days free</span>
            </div>
            <p className="mt-1 text-[0.86rem] text-slate-500">The shortest road from learning this to being hired for it</p>
            <div className="mt-5 flex items-end gap-2">
              {wantAnnual && <span className="pb-1 text-2xl font-semibold text-slate-400 line-through">$49</span>}
              <span className="text-[2.8rem] font-bold leading-none tracking-tight text-[#10192e]">{wantAnnual ? "$29" : "$49"}</span>
              <span className="whitespace-nowrap pb-1 text-sm font-medium text-slate-500">per month</span>
            </div>
            <p className="mt-2 text-[0.84rem] text-slate-600">
              {wantAnnual ? "$348 billed yearly after your trial · save $240 a year" : "Billed monthly after your trial · cancel in one click"}
            </p>
          </div>
          <div className="flex flex-1 flex-col px-7 pb-7">
            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Everything in Explore, plus</p>
            <ul className="mt-4 flex-1 space-y-3">
              {PRO_PERKS.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[0.9rem] leading-snug text-[#10192e]">
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#6a5cff] text-white">
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => checkout("trial")} disabled={pending !== null} className="am-primary mt-7">
              {pending === "trial" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Opening checkout...
                </>
              ) : (
                "Start your 3-day free trial"
              )}
            </button>
            {/* The same purchase, for someone who already decided and would
                rather not wait three days to know the card works. Only shown
                when the second link actually exists, so a misconfigured env
                never offers a button that 503s. */}
            {directLinkUrl && (
              <p className="mt-2.5 text-center text-[0.82rem] text-slate-500">
                Already sure?{" "}
                <button
                  type="button"
                  onClick={() => checkout("direct")}
                  disabled={pending !== null}
                  className="font-medium text-[#39415a] underline underline-offset-4 hover:text-[#10192e]"
                >
                  {pending === "direct" ? "Opening checkout…" : `Pay ${wantAnnual ? "$348" : "$49"} now`}
                </button>
              </p>
            )}
            {error ? (
              <p className="mt-3 text-sm font-medium text-[#d92d20]" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <ul className="mt-6 flex flex-col items-center gap-2 text-[0.82rem] text-slate-500 sm:flex-row sm:justify-center sm:gap-8">
        {ASSURANCES.map(({ Icon, text }) => (
          <li key={text} className="flex items-center gap-2">
            <Icon className="h-4 w-4 shrink-0 text-[#5546e0]" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>

      {/* One voice from someone who has run cohorts on it. */}
      <p className="mt-12 text-center text-[0.84rem] text-slate-500">
        <b className="font-semibold text-[#10192e]">50+</b> analysts trained
      </p>
      <figure className="mx-auto mt-3 max-w-[640px] rounded-3xl border border-[#eef0f5] bg-[#fafafc] px-7 py-6 text-center">
        <span className="inline-flex gap-0.5 text-[#f5a524]" aria-label="5 out of 5 stars">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-4 w-4" fill="currentColor" strokeWidth={0} />
          ))}
        </span>
        <blockquote className="mt-3 text-[1rem] leading-relaxed text-[#10192e]">
          &ldquo;Hands down one of the best services. Our students now work in tech, running their own SOC projects thanks to real hands-on experience.&rdquo;
        </blockquote>
        <figcaption className="mt-4 flex items-center justify-center gap-3 text-left text-[0.84rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kenneth.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
          <span>
            <strong className="block font-semibold text-[#10192e]">Kenneth Ellington</strong>
            <span className="text-slate-500">Coach and instructor, Ellington Cyber Academy</span>
          </span>
        </figcaption>
      </figure>

      <div className="mx-auto mt-10 max-w-[640px]">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Before you start</p>
        <div className="mt-4 divide-y divide-[#eef0f5] border-y border-[#eef0f5]">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4" name="up-faq">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[0.95rem] font-semibold text-[#10192e]">
                {f.q}
                <span className="text-lg leading-none text-slate-400 transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-2 text-[0.88rem] leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      {/* Which account is about to be charged belongs with the decision. */}
      <p className="mt-10 text-center text-[0.82rem] text-slate-500">
        Signed in as <span className="font-medium text-[#39415a]">{user?.email}</span>
      </p>
    </AuthMinimal>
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
