import "server-only";
import { randomUUID } from "crypto";
import { execFile } from "child_process";
import { chmod, copyFile, readFile, unlink, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { promisify } from "util";
import ffmpegPath from "ffmpeg-static";
import { CHALLENGE_PATHS, MISSION_CATALOG, type MissionCatalogEntry } from "@/lib/academy-missions";
import type { Results } from "@/lib/academy-score";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { CLIP_MAX_BYTES, CLIP_MAX_SECONDS } from "@/lib/academy-clip-limits";

const run = promisify(execFile);

// Verified challenge clips. A student records a challenge in the browser and,
// once a question in it is answered correctly while the recording is running,
// may add the recording to their Proof Profile. Solves are written by the
// server alone (mission-answer), so the verification here cannot be faked
// from the page. The video goes straight from the browser to the private
// proof-clips bucket through a signed upload URL: it is far larger than the
// 4.5 MB a Vercel request can carry.

export type ChallengeKey = MissionCatalogEntry["challenge"];
export type ChallengeClip = {
  id: string;
  challenge: ChallengeKey;
  path: string;
  sizeBytes: number;
  durationSec: number;
  recordedAt: string | null;
  solvedAt: string | null;
  status: "pending" | "ready";
  /** The still frame shown before the clip plays, once it has arrived. */
  posterPath: string | null;
  createdAt: string;
};

const BUCKET = "proof-clips";
const TABLE = "academy_challenge_clips";
/** How long a playback link works. Long enough to watch and scrub a 15-minute clip. */
const PLAY_SECONDS = 4 * 60 * 60;

export const isChallengeKey = (v: unknown): v is ChallengeKey => typeof v === "string" && Object.hasOwn(CHALLENGE_PATHS, v);

// A little slack on each side of the recording window. The route has already
// moved recordedAt onto the server's clock, so this only covers network delay.
const RECORDING_SLACK_MS = 30_000;

/**
 * The solve a clip is stamped with. First choice is the latest correct answer,
 * among the challenge's questions, reached while this recording was running.
 * A challenge like Ticket Queue holds twenty-odd questions, and a clip only has
 * to prove the one it shows. Failing that, the latest solve in the challenge
 * from before the recording ended: a student who solved a ticket and then
 * recorded a walkthrough of it could otherwise never add the clip, because a
 * solved question cannot be answered again. Null only when nothing in the
 * challenge has been solved, which is the one case worth refusing.
 */
export function recordingSolvedAt(
  results: Results,
  challenge: ChallengeKey,
  recordedAt: string,
  durationSec: number
): string | null {
  const startedMs = Date.parse(recordedAt);
  if (Number.isNaN(startedMs)) return null;
  const from = startedMs - RECORDING_SLACK_MS;
  const to = startedMs + durationSec * 1000 + RECORDING_SLACK_MS;
  const ids = Object.values(MISSION_CATALOG).filter((m) => m.challenge === challenge).map((m) => m.id);
  const times = ids
    .map((id) => results[id])
    .filter((r): r is Results[string] & { at: string } => Boolean(r?.solved && r.at))
    .map((r) => r.at)
    .filter((at) => {
      const t = Date.parse(at);
      return !Number.isNaN(t) && t >= from && t <= to;
    })
    .sort();
  if (times.length) return times[times.length - 1];
  const earlier = ids
    .map((id) => results[id])
    .filter((r): r is Results[string] & { at: string } => Boolean(r?.solved && r.at))
    .map((r) => r.at)
    .filter((at) => {
      const t = Date.parse(at);
      return !Number.isNaN(t) && t <= to;
    })
    .sort();
  return earlier[earlier.length - 1] ?? null;
}

function fromRow(r: Record<string, unknown>): ChallengeClip {
  return {
    id: String(r.id),
    challenge: String(r.challenge) as ChallengeKey,
    path: String(r.path),
    sizeBytes: Number(r.size_bytes) || 0,
    durationSec: Number(r.duration_sec) || 0,
    recordedAt: typeof r.recorded_at === "string" ? r.recorded_at : null,
    solvedAt: typeof r.solved_at === "string" ? r.solved_at : null,
    status: r.status === "ready" ? "ready" : "pending",
    posterPath: typeof r.poster_path === "string" ? r.poster_path : null,
    createdAt: String(r.created_at ?? ""),
  };
}

const posterPathFor = (videoPath: string) => videoPath.replace(/\.(webm|mp4)$/, ".jpg");
/** mp4 plays everywhere including Safari and iPhone; webm is the fallback. */
const extFor = (contentType: string | undefined) => (contentType && /mp4/i.test(contentType) ? "mp4" : "webm");

export const clipsAvailable = () => Boolean(supabaseAdmin);

export async function listClips(userId: string, readyOnly = false): Promise<ChallengeClip[]> {
  if (!supabaseAdmin) return [];
  let q = supabaseAdmin.from(TABLE).select("*").eq("user_id", userId).order("created_at", { ascending: true });
  if (readyOnly) q = q.eq("status", "ready");
  const { data, error } = await q;
  if (error) {
    // Before academy.sql adds the table, a profile simply has no clips.
    if (!/does not exist|schema cache/i.test(error.message)) console.error(`${TABLE} read failed`, error.message);
    return [];
  }
  return (data ?? []).map(fromRow);
}

/** Reserves a clip and returns where the browser uploads it. */
export async function startClip(
  userId: string,
  challenge: ChallengeKey,
  sizeBytes: number,
  durationSec: number,
  recordedAt: string | null,
  solvedAt: string,
  contentType?: string
): Promise<{ id: string; uploadUrl: string; posterUploadUrl: string | null } | null> {
  if (!supabaseAdmin) return null;
  const id = randomUUID();
  const path = `${userId}/${challenge}-${id}.${extFor(contentType)}`;
  const { error } = await supabaseAdmin.from(TABLE).insert({
    id,
    user_id: userId,
    challenge,
    path,
    size_bytes: Math.min(sizeBytes, CLIP_MAX_BYTES),
    duration_sec: Math.max(0, Math.min(Math.round(durationSec), CLIP_MAX_SECONDS)),
    recorded_at: recordedAt,
    solved_at: solvedAt,
    status: "pending",
  });
  if (error) {
    console.error(`${TABLE} insert failed`, error.message);
    return null;
  }
  const signed = await supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (signed.error || !signed.data) {
    console.error("proof clip upload URL failed", signed.error?.message);
    await supabaseAdmin.from(TABLE).delete().eq("id", id);
    return null;
  }
  // The still frame is optional: a clip without one shows a plain dark frame.
  const poster = await supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(posterPathFor(path));
  return { id, uploadUrl: signed.data.signedUrl, posterUploadUrl: poster.data?.signedUrl ?? null };
}

/**
 * MediaRecorder writes a fragmented MP4 (a small moov followed by moof/mdat
 * fragments) that many players -- Safari and iPhone above all -- refuse to play
 * in a <video> element. The video is already H.264, so a lossless `-c copy`
 * remux rebuilds it as a progressive, faststart MP4 that plays everywhere, with
 * no re-encoding. WebM clips need no remux. On any failure the original upload
 * is kept, so a clip is never lost to this step. Returns the new byte size, or
 * null when the remux was skipped or failed and the original stands.
 */
// The ffmpeg binary Vercel traces into the function can arrive without its
// execute bit, and the function root is read-only, so we run it from a copy in
// the writable tmp dir with the bit set. Prepared once per cold start.
let preparedFfmpeg: string | null | undefined;
async function ffmpegBin(): Promise<string | null> {
  if (preparedFfmpeg !== undefined) return preparedFfmpeg;
  if (!ffmpegPath) return (preparedFfmpeg = null);
  const dest = join(tmpdir(), "pvx-ffmpeg");
  try {
    await copyFile(ffmpegPath, dest);
    await chmod(dest, 0o755);
    return (preparedFfmpeg = dest);
  } catch (err) {
    console.error("proof clip ffmpeg prepare failed, using traced path", err instanceof Error ? err.message : err);
    try {
      await chmod(ffmpegPath, 0o755);
    } catch {}
    return (preparedFfmpeg = ffmpegPath);
  }
}

async function remuxToProgressive(path: string): Promise<number | null> {
  if (!supabaseAdmin || !/\.mp4$/i.test(path)) return null;
  const bin = await ffmpegBin();
  if (!bin) return null;
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(path);
  if (error || !data) return null;
  const tag = randomUUID();
  const inPath = join(tmpdir(), `clip-${tag}-in.mp4`);
  const outPath = join(tmpdir(), `clip-${tag}-out.mp4`);
  try {
    const input = Buffer.from(await data.arrayBuffer());
    await writeFile(inPath, input);
    await run(bin, ["-y", "-i", inPath, "-c", "copy", "-movflags", "+faststart", outPath], { timeout: 110_000, maxBuffer: 1 << 20 });
    const out = await readFile(outPath);
    if (out.length <= 0 || out.length > CLIP_MAX_BYTES) return null;
    const up = await supabaseAdmin.storage.from(BUCKET).upload(path, out, { contentType: "video/mp4", upsert: true });
    if (up.error) {
      console.error("proof clip remux upload failed", up.error.message);
      return null;
    }
    console.log("proof clip remuxed", path, input.length, "->", out.length);
    return out.length;
  } catch (err) {
    console.error("proof clip remux failed", err instanceof Error ? err.message : err);
    return null;
  } finally {
    await Promise.allSettled([unlink(inPath), unlink(outPath)]);
  }
}

/** Marks an uploaded clip live once the file is really there, and retires the challenge's older clip. */
export async function confirmClip(userId: string, id: string): Promise<ChallengeClip | null> {
  if (!supabaseAdmin) return null;
  const clips = await listClips(userId);
  const clip = clips.find((c) => c.id === id);
  if (!clip) return null;
  const name = clip.path.split("/").pop() ?? "";
  const { data: found } = await supabaseAdmin.storage.from(BUCKET).list(userId, { search: name, limit: 5 });
  const file = (found ?? []).find((f) => f.name === name);
  const size = Number((file?.metadata as { size?: number } | null)?.size ?? 0);
  if (!file || size <= 0 || size > CLIP_MAX_BYTES) return null;
  // Rebuild the fragmented MediaRecorder MP4 into a progressive one so it plays
  // in every browser. The original (and its size) stands if the remux is skipped or fails.
  const finalSize = (await remuxToProgressive(clip.path)) ?? size;
  const posterName = posterPathFor(clip.path).split("/").pop() ?? "";
  const { data: posters } = await supabaseAdmin.storage.from(BUCKET).list(userId, { search: posterName, limit: 5 });
  const posterPath = (posters ?? []).some((f) => f.name === posterName) ? posterPathFor(clip.path) : null;
  const { error } = await supabaseAdmin.from(TABLE).update({ status: "ready", size_bytes: finalSize, poster_path: posterPath }).eq("id", id).eq("user_id", userId);
  if (error) {
    console.error(`${TABLE} confirm failed`, error.message);
    return null;
  }
  for (const old of clips.filter((c) => c.challenge === clip.challenge && c.id !== id)) await removeClip(userId, old);
  return { ...clip, status: "ready", sizeBytes: finalSize, posterPath };
}

async function removeClip(userId: string, clip: ChallengeClip) {
  if (!supabaseAdmin) return;
  await supabaseAdmin.from(TABLE).delete().eq("id", clip.id).eq("user_id", userId);
  await supabaseAdmin.storage.from(BUCKET).remove([clip.path, posterPathFor(clip.path)]);
}

export async function deleteClip(userId: string, id: string): Promise<boolean> {
  const clip = (await listClips(userId)).find((c) => c.id === id);
  if (!clip) return false;
  await removeClip(userId, clip);
  return true;
}

/** A short-lived link the video player can stream from, with seeking. */
export async function clipPlayUrl(clip: ChallengeClip, poster = false): Promise<string | null> {
  if (!supabaseAdmin) return null;
  const path = poster ? clip.posterPath : clip.path;
  if (!path) return null;
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, PLAY_SECONDS);
  return error || !data ? null : data.signedUrl;
}
