import type { MetadataRoute } from "next";

const base = "https://purvex.io";

// Public, indexable pages of the training site only. App and account routes
// (/range, /academy, /account, /p, /verify, /api) are gated or private and
// are kept out of the sitemap and disallowed in robots.ts. The security-teams
// product (/pricing, /get-purvex, /install-guide) is unlisted and noindex, so a
// student searching for PurveX lands on training, not a company tool.
const routes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "", priority: 1.0, changeFrequency: "weekly" },
  { path: "/cybersecurity-training", priority: 0.9, changeFrequency: "weekly" },
  { path: "/resources/soc-starter-checklist", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/legal/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/legal/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return routes.map((r) => ({
    url: `${base}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
