import { unsubscribeByToken } from "@/lib/newsletter-subscribers";
import { resultPage } from "@/lib/newsletter-page";

export const runtime = "nodejs";

// One-click unsubscribe from the link in every issue's footer.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const ok = await unsubscribeByToken(token);
  const html = ok
    ? resultPage(
        "You're unsubscribed",
        "You won't get The Shift anymore. No hard feelings — the door's open if you change your mind.",
        { href: "https://purvex.io", label: "Back to purvex.io" },
      )
    : resultPage(
        "Couldn't unsubscribe",
        "That link didn't work. Email support@purvex.io and we'll take you off the list.",
      );
  return new Response(html, {
    status: ok ? 200 : 400,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

// Some mail clients POST the List-Unsubscribe URL (one-click, RFC 8058).
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  await unsubscribeByToken(token);
  return new Response(null, { status: 204 });
}
