import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { stat } from "fs/promises";
import { promisify } from "util";
import ffmpegPath from "ffmpeg-static";

// Temporary diagnostic: reports whether the bundled ffmpeg binary exists, is
// executable and runs on this Vercel function, so the clip remux failure can be
// pinned without runtime-log access. Guarded by a key and returns no user data.
// Remove once the clip remux is confirmed working.
export const runtime = "nodejs";
export const maxDuration = 30;

const run = promisify(execFile);

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("k") !== "pvx-ffdiag-2026") {
    return new NextResponse(null, { status: 404 });
  }
  const out: Record<string, unknown> = { ffmpegPath };
  if (ffmpegPath) {
    try {
      const s = await stat(ffmpegPath);
      out.exists = true;
      out.size = s.size;
      out.mode = (s.mode & 0o777).toString(8);
    } catch (e) {
      out.exists = false;
      out.statErr = e instanceof Error ? (e as NodeJS.ErrnoException).code ?? e.message : String(e);
    }
    try {
      const { stdout } = await run(ffmpegPath, ["-version"], { timeout: 20_000, maxBuffer: 1 << 20 });
      out.version = stdout.split("\n")[0];
    } catch (e) {
      out.spawnErr = e instanceof Error ? (e as NodeJS.ErrnoException).code ?? e.message : String(e);
    }
  } else {
    out.exists = false;
    out.note = "ffmpeg-static returned null";
  }
  return NextResponse.json(out);
}
