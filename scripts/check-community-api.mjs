// Optional smoke test of the deployed public contract. No user sessions, no rows
// fetched, no real writer IDs and no changes to profiles, posts or counters.
import { readFile } from "node:fs/promises";
import { loadEnv } from "vite";
import { createClient } from "@supabase/supabase-js";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const env = loadEnv("production", root, "VITE_SUPABASE_");
const config = await readFile(new URL("../supabase/config.toml", import.meta.url), "utf8");
const reference = config.match(/^project_id\s*=\s*"([a-z0-9]+)"/m)?.[1];
const endpoint = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
function isPublicKey() {
  if (key.startsWith("sb_publishable_")) return true;
  try {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    return payload.role === "anon" && payload.ref === reference;
  } catch { return false; }
}

if (!reference || endpoint !== "https://" + reference + ".supabase.co" || !isPublicKey()) {
  console.error("Community checks skipped. Set this project's URL and public browser key.");
  process.exit(1);
}

const client = createClient(endpoint, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: {fetch: (url, options) => fetch(url, {...options, redirect: "error", signal: AbortSignal.timeout(10000)})},
});

const checks = [
  ["Published articles", client.from("entry_revisions")
    .select("entry_slug,author_id,status,change_summary,title,category,summary,content,tags,created_at,reviewed_at", {head: true})
    .eq("status","approved").limit(0)],
  ["Public bylines", client.from("profiles").select("id,display_name,avatar_url,contributions_count", {head:true}).limit(0)],
  ["Discussions", client.from("entry_talk").select("id,entry_slug,body,author_id,created_at", {head:true}).limit(0)],
  // The RPC rejects empty lists before accessing any counter, even for the current week.
  ["Weekly reads", client.rpc("record_weekly_reads", {p_week:"2000-01-02", p_writers:[]}), true],
];
const results = await Promise.all(checks.map(async ([name, query, shouldRejectEmpty]) => {
  try {
    const {error, data, status} = await query;
    const ok = !error && (shouldRejectEmpty ? data === false : status >= 200 && status < 300);
    return { name, ok, status, missing: error?.code === "PGRST202" };
  } catch { return {name, ok:false, status:0}; }
}));
for (const {name, ok, status, missing} of results) {
  console.log(name + " — " + (ok ? "OK" : missing ? "RPC unavailable" : "check failed") + " (" + status + ")");
}
if (results.some(r => !r.ok)) process.exitCode = 1;
