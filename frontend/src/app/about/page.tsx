import { permanentRedirect } from "next/navigation";

// The About page was retired: the homepage already carries the story and the
// proof. Old links and search results land on the homepage instead.
export default function Page() {
  permanentRedirect("/");
}
