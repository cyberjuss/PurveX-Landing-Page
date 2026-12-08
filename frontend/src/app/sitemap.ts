import type { MetadataRoute } from "next";

const base = "https://purvex.io";

// Public, indexable marketing pages only. App and account routes
// (/range, /academy, /account, /p, /verify, /api) are gated or private and
// are kept out of the sitemap and disallowed in robots.ts.
const routes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "", priority: 1.0, changeFrequency: "weekly" },
  { path: "/platform", priority: 0.9, changeFrequency: "weekly" },
  { path: "/cybersecurity-training", priority: 0.9, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.8, changeFrequency: "weekly" },
  { path: "/get-purvex", priority: 0.8, changeFrequency: "weekly" },
  { path: "/resources/soc-starter-checklist", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about/founder", priority: 0.6, changeFrequency: "monthly" },
  { path: "/install-guide", priority: 0.6, changeFrequency: "monthly" },
  { path: "/install-guide/installation", priority: 0.5, changeFrequency: "monthly" },
  { path: "/install-guide/first-run", priority: 0.5, changeFrequency: "monthly" },
  { path: "/install-guide/features", priority: 0.5, changeFrequency: "monthly" },
  { path: "/install-guide/windows", priority: 0.4, changeFrequency: "monthly" },
  { path: "/install-guide/troubleshooting", priority: 0.4, changeFrequency: "monthly" },
  { path: "/install-guide/faq", priority: 0.4, changeFrequency: "monthly" },
  { path: "/install-guide/data-handling", priority: 0.4, changeFrequency: "monthly" },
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
