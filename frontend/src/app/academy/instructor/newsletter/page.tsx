import { NewsletterReview } from "@/components/academy/newsletter-review";

// Admin-only review of "The Shift" issues. The API behind it enforces admin —
// this page just renders the client reviewer, which shows "Admins only" to
// anyone else.
export default function NewsletterReviewPage() {
  return <NewsletterReview />;
}
