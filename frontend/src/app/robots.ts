import type { MetadataRoute } from "next";

// Let crawlers index the marketing site; keep them out of app, account and
// per-user routes (which are gated anyway, so this just saves crawl budget).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/academy/",
          "/range/",
          "/account/",
          "/p/",
          "/verify/",
          "/review",
          "/my-license",
          "/reset-password",
          "/forgot-password",
        ],
      },
    ],
    sitemap: "https://purvex.io/sitemap.xml",
    host: "https://purvex.io",
  };
}
