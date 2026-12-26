import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { Geist, Space_Grotesk } from "next/font/google";
import RootClientLayout from "./root-client";
import { SHARE_IMAGE } from "@/lib/share-image";

const defaultTitle = "PurveX";
const defaultDescription =
  "PurveX helps organizations strengthen their security operations and develop the cybersecurity talent needed to support them.";

// Structured data for brand search results and knowledge-panel eligibility.
const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PurveX",
    url: "https://purvex.io",
    logo: "https://purvex.io/logo.png",
    description: defaultDescription,
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PurveX",
    url: "https://purvex.io",
  },
];

export const metadata: Metadata = {
  metadataBase: new URL("https://purvex.io"),
  title: { default: defaultTitle, template: "%s | PurveX" },
  description: defaultDescription,
  icons: {
    icon: [
      { url: "/purvex-favicon.svg?v=3", type: "image/svg+xml", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "256x256" },
      { url: "/favicon.ico?v=3", type: "image/x-icon", sizes: "any" },
    ],
    shortcut: "/purvex-favicon.svg?v=3",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "PurveX",
    title: defaultTitle,
    description: defaultDescription,
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [SHARE_IMAGE.url],
  },
};

// viewport-fit=cover lets the mobile nav, menu and contact dock pad
// themselves around notches and the home indicator via env(safe-area-*).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbfcfe",
};

const inter = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
});

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce") || undefined;

  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} bg-background`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" href="/purvex-favicon.svg?v=3" />
        <link rel="apple-touch-icon" sizes="180x180" href="/logo.png?v=6" />
        <link rel="shortcut icon" href="/purvex-favicon.svg?v=3" />
        {nonce ? <meta name="csp-nonce" content={nonce} /> : null}
        {structuredData.map((entry) => (
          <script
            key={entry["@type"]}
            type="application/ld+json"
            nonce={nonce}
            dangerouslySetInnerHTML={{ __html: JSON.stringify(entry) }}
          />
        ))}
      </head>
      <body className={`${inter.className} text-foreground`} suppressHydrationWarning>
        <RootClientLayout>{children}</RootClientLayout>
      </body>
    </html>
  );
}
