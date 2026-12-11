// One-time setup: create the Range Pro ANNUAL price ($348/year) and a Stripe
// Payment Link for it, carrying the `purvex_product: range_pro` marker so the
// existing webhook grants Pro automatically (no webhook change needed).
//
// Run from the frontend/ directory with YOUR OWN Stripe secret key. The key
// stays in your shell; it is never committed and never leaves your machine:
//
//   STRIPE_SECRET_KEY=sk_live_xxx node scripts/stripe-create-annual.mjs
//
// Use your TEST key (sk_test_...) first to dry-run, then the live key.
// When it finishes it prints the line to paste into Vercel:
//   NEXT_PUBLIC_STRIPE_RANGE_PRO_ANNUAL_LINK_URL=https://buy.stripe.com/...

import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Set STRIPE_SECRET_KEY first, e.g.  STRIPE_SECRET_KEY=sk_live_... node scripts/stripe-create-annual.mjs");
  process.exit(1);
}

const stripe = new Stripe(key);
const MARKER = "range_pro"; // must match RANGE_MARKER in src/lib/range-billing.ts
const ANNUAL_CENTS = 34800; // $348.00 / year

async function main() {
  // 1. Reuse the existing Range Pro product so billing stays one product.
  //    Prefer STRIPE_RANGE_PRO_PRODUCT_ID; else find the product that carries
  //    the marker; else create one.
  let productId = (process.env.STRIPE_RANGE_PRO_PRODUCT_ID || "").trim();
  if (!productId) {
    const products = await stripe.products.list({ active: true, limit: 100 });
    const match = products.data.find((p) => p.metadata?.purvex_product === MARKER);
    if (match) productId = match.id;
  }
  if (!productId) {
    const created = await stripe.products.create({
      name: "Range Pro",
      metadata: { purvex_product: MARKER },
    });
    productId = created.id;
    console.log("Created product:", productId);
  } else {
    console.log("Using existing product:", productId);
  }

  // 2. Annual price. The marker metadata is what makes the webhook treat a
  //    payment on this price as Range Pro.
  const price = await stripe.prices.create({
    product: productId,
    currency: "usd",
    unit_amount: ANNUAL_CENTS,
    recurring: { interval: "year" },
    nickname: "Range Pro Annual ($348/yr)",
    metadata: { purvex_product: MARKER },
  });
  console.log("Created annual price:", price.id);

  // 3. Payment Link with a 3-day trial, to match the monthly offer.
  const link = await stripe.paymentLinks.create({
    line_items: [{ price: price.id, quantity: 1 }],
    subscription_data: { trial_period_days: 3, metadata: { purvex_product: MARKER } },
    allow_promotion_codes: true,
    after_completion: { type: "redirect", redirect: { url: "https://purvex.io/range" } },
  });

  console.log("\n==================== DONE ====================");
  console.log("Paste this into Vercel  ->  Settings  ->  Environment Variables (Production):\n");
  console.log("NEXT_PUBLIC_STRIPE_RANGE_PRO_ANNUAL_LINK_URL=" + link.url);
  console.log("\nThen redeploy. The annual button will charge $348/year and grant Pro.");
}

main().catch((err) => {
  console.error("\nFailed:", err?.message || err);
  process.exit(1);
});
