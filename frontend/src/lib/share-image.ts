// The share card every public marketing page names. A page that sets its own
// openGraph replaces the root layout's whole openGraph object, image included,
// so each one spreads these in.
export const SHARE_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: "PurveX: SOC analyst training in your own live Active Directory lab" };
export const shareImages = { openGraph: { images: [SHARE_IMAGE] }, twitter: { card: "summary_large_image" as const, images: [SHARE_IMAGE.url] } };
