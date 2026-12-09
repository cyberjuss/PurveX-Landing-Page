"use client";

import { supabase } from "@/lib/supabase";

export async function sendHold(input: { name: string; email: string; need: string; source: string }) {
  if (!supabase) {
    throw new Error("Holds are not configured yet. Try again shortly.");
  }

  const { error } = await supabase.from("conversation_holds").insert({
    name: input.name,
    email: input.email,
    need: input.need,
    source: input.source,
  });

  if (error) {
    if (error.code === "PGRST205" || /conversation_holds/i.test(error.message)) {
      // Setup detail for the developer — never shown to visitors.
      console.error("[holds] The conversation_holds table is missing. Run frontend/supabase/holds.sql in the Supabase SQL editor.");
      throw new Error("We couldn't save that just now. Please try again in a moment.");
    }
    console.error("[holds] insert failed:", error.message);
    throw new Error("We couldn't save that just now. Please try again in a moment.");
  }
}
