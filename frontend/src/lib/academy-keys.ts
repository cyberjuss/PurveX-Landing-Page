import "server-only";
import { createHash, randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Connection keys for a student's own tools. Two kinds, each 256 bits of
// randomness, stored only as a SHA-256 so a database leak hands out nothing
// usable. The raw key is shown to the student once, when it is created.
//
// - pvx_ : the MCP key a student's AI client (Claude) connects with, and that a
//   self-hosted lab uploads snapshots with.
// - pvl_ : the key a hosted lab gets on first boot. It can only upload snapshots,
//   kept separate so a hosted lab never revokes the student's Claude connection.
//
// A key maps to exactly one user, by an exact hash lookup, so every upload and
// every tool call is scoped to the key's owner and nothing else.

const KEY_PREFIX = "pvx_";
const LAB_KEY_PREFIX = "pvl_";

// Per-process fallback when Supabase is not configured (local dev).
const memoryKeys = new Map<string, { userId: string; createdAt: string; lastUsedAt: string | null }>();
const memoryLabKeys = new Map<string, string>();

function hashKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export type McpKeyInfo = { createdAt: string; lastUsedAt: string | null } | null;

export async function getMcpKeyInfo(userId: string): Promise<McpKeyInfo> {
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from("academy_mcp_keys")
      .select("created_at, last_used_at")
      .eq("user_id", userId)
      .maybeSingle();
    return data ? { createdAt: data.created_at, lastUsedAt: data.last_used_at } : null;
  }
  for (const row of memoryKeys.values()) {
    if (row.userId === userId) return { createdAt: row.createdAt, lastUsedAt: row.lastUsedAt };
  }
  return null;
}

export async function revokeMcpKey(userId: string) {
  for (const [hash, row] of memoryKeys) if (row.userId === userId) memoryKeys.delete(hash);
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin.from("academy_mcp_keys").delete().eq("user_id", userId);
    if (error) throw new Error(error.message);
  }
}

// One key per student: creating a new key replaces the old one.
export async function createMcpKey(userId: string): Promise<string> {
  await revokeMcpKey(userId);
  const key = KEY_PREFIX + randomBytes(32).toString("base64url");
  const createdAt = new Date().toISOString();
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin
      .from("academy_mcp_keys")
      .insert({ user_id: userId, key_hash: hashKey(key), created_at: createdAt });
    if (error) throw new Error(error.message);
  } else {
    memoryKeys.set(hashKey(key), { userId, createdAt, lastUsedAt: null });
  }
  return key;
}

export async function resolveMcpKey(key: string): Promise<string | null> {
  if (!key.startsWith(KEY_PREFIX)) return null;
  const hash = hashKey(key);
  const now = new Date().toISOString();
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin.from("academy_mcp_keys").select("user_id").eq("key_hash", hash).maybeSingle();
    if (!data) return null;
    await supabaseAdmin.from("academy_mcp_keys").update({ last_used_at: now }).eq("key_hash", hash);
    return data.user_id as string;
  }
  const row = memoryKeys.get(hash);
  if (!row) return null;
  row.lastUsedAt = now;
  return row.userId;
}

export async function createLabKey(userId: string): Promise<string> {
  const key = LAB_KEY_PREFIX + randomBytes(32).toString("base64url");
  for (const [hash, id] of memoryLabKeys) if (id === userId) memoryLabKeys.delete(hash);
  memoryLabKeys.set(hashKey(key), userId);
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin
      .from("academy_lab_keys")
      .upsert({ user_id: userId, key_hash: hashKey(key), created_at: new Date().toISOString(), last_used_at: null });
    if (error) throw new Error(error.message);
  }
  return key;
}

/** The student a lab-sync key belongs to: a hosted-lab key, or the MCP key a self-hosted lab uses. */
export async function resolveLabKey(key: string): Promise<string | null> {
  if (!key.startsWith(LAB_KEY_PREFIX)) return resolveMcpKey(key);
  const hash = hashKey(key);
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin.from("academy_lab_keys").select("user_id").eq("key_hash", hash).maybeSingle();
    if (data) {
      await supabaseAdmin.from("academy_lab_keys").update({ last_used_at: new Date().toISOString() }).eq("key_hash", hash);
      return data.user_id as string;
    }
  }
  return memoryLabKeys.get(hash) ?? null;
}
