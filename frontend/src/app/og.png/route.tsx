import { readFile } from "fs/promises";
import path from "path";
import { ImageResponse } from "next/og";

// The card LinkedIn, Slack and iMessage show when a PurveX page is shared.
// Built once at deploy time from the brand mark and the site's own words.
export const dynamic = "force-static";

export async function GET() {
  const mark = await readFile(path.join(process.cwd(), "public", "purvex-favicon.svg"));
  const src = `data:image/svg+xml;base64,${mark.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "linear-gradient(135deg, #fbfcfe 0%, #f1efff 100%)", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width={64} height={64} alt="" />
          <div style={{ fontSize: 40, fontWeight: 700, color: "#0f172a", letterSpacing: -1 }}>PurveX</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 78, fontWeight: 800, color: "#0f172a", letterSpacing: -3, lineHeight: 1.05 }}>
            Break in by&nbsp;<span style={{ color: "#5546e0" }}>doing the real work</span>
          </div>
          <div style={{ fontSize: 34, color: "#475569", lineHeight: 1.35, maxWidth: 940 }}>
            SOC analyst training in your own live Active Directory lab, with a portfolio employers can verify.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: "#5546e0", fontWeight: 600 }}>
          <div style={{ width: 48, height: 6, borderRadius: 3, background: "#5546e0" }} />
          purvex.io
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
