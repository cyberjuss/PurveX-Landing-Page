import { permanentRedirect } from "next/navigation";

// Legacy consulting URL. Its old target, About, is retired, so old links go home.
export default function Page() {
  permanentRedirect("/");
}
