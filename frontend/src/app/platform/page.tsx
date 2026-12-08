import { redirect } from "next/navigation";

// The platform is not something we're shipping yet, so /platform is hidden:
// it redirects home and is kept out of the nav and sitemap. To bring it back,
// restore the render below to <PlatformComingSoon /> (waitlist) or
// <PlatformPage /> (the full page) -- both components are still in the repo.
export default function Page() {
  redirect("/");
}
