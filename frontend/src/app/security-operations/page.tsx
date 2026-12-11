import { permanentRedirect } from "next/navigation";

// Legacy consulting URL. The founder page is no longer surfaced, so send old
// links to About.
export default function Page() {
  permanentRedirect("/about");
}
