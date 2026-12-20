import type { ReactNode } from "react";
import { curlyQuotes } from "@/lib/typography";
import { BannerGlyph, type BannerIdentity } from "./banner-glyphs";

// The titled banner at the top of a lesson page. Shared so every page wears
// the same header: deckable lessons render it from inside the scroll view, and
// challenges, resources and mission pages render it above their own content.
// With an image it carries that image under a dark wash (the hero sections);
// without one it falls back to the branded, textured gradient. Every tab in a
// week shares the week's photo but carries its own identity (a topic glyph, an
// accent tint and a photo crop) so no two tabs wear the same banner. The styles
// live in lesson-deck.css alongside the rest of the banner rules.
export function LessonBanner({
  label,
  bannerImage,
  bannerCredit,
  id,
  kicker,
}: {
  label: string;
  bannerImage?: string;
  bannerCredit?: string;
  /** Per-tab identity: glyph, photo crop and accent. */
  id?: BannerIdentity;
  /** The small line over the title; the chapter and its length on the week page. */
  kicker?: ReactNode;
}) {
  return (
    <header
      className={`lk-banner${bannerImage ? " lk-banner--img" : ""}`}
      style={id ? { ["--tab-accent" as string]: id.accent } : undefined}
    >
      {bannerImage && (
        <img
          className="lk-banner__bg"
          src={bannerImage}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          aria-hidden
          style={id ? { objectPosition: id.position } : undefined}
        />
      )}
      {id && bannerImage && <BannerGlyph id={id.glyph} className="lk-banner__glyph" />}
      <div className="lk-banner__inner">
        <span className="lk-banner__kicker">{kicker ?? "PurveX Range"}</span>
        <h1 className="lk-banner__title">{curlyQuotes(label)}</h1>
      </div>
      {bannerCredit && <span className="lk-banner__credit">{bannerCredit}</span>}
    </header>
  );
}
