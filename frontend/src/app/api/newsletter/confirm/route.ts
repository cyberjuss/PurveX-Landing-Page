import { confirmSubscriber } from "@/lib/newsletter-subscribers";
import { resultPage } from "@/lib/newsletter-page";

export const runtime = "nodejs";

// The reader clicks the confirm link from the double-opt-in email.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const email = await confirmSubscriber(token);
  const html = email
    ? resultPage(
        "You're on the list",
        "You'll get The Shift once a month, one real SOC skill each time. The first issue is on its way soon.",
        { href: "https://purvex.io/cybersecurity-training", label: "Start training free" },
      )
    : resultPage(
        "That link didn't work",
        "This confirmation link is invalid or has already been used. Try subscribing again from purvex.io.",
        { href: "https://purvex.io", label: "Back to purvex.io" },
      );
  return new Response(html, {
    status: email ? 200 : 400,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
