// Edge Function "api"(설계 09 문서 2절, 14절 8). 지금은 확인 3건용 최소판이다.
// 확인 내용: Deno에서 도메인 묶음 실행, service role로 app_state 읽기.
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildSeed, E } from "../_shared/domain.js";

const ORIGINS = ["https://ahrns1.github.io", "http://localhost:3000"];

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

Deno.serve(async (req) => {
  const h = { ...cors(req), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const origin = req.headers.get("origin");
  if (origin && !ORIGINS.includes(origin)) return new Response(JSON.stringify({ ok: false, code: "ORIGIN" }), { status: 403, headers: h });

  const now = Date.now();
  const db = buildSeed(now);
  const changed = E.applyDeadlines(db, now);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await sb.from("state_signal").select("version").eq("id", 1).maybeSingle();
  const st = await sb.from("app_state").select("id", { count: "exact", head: true });
  return new Response(JSON.stringify({
    ok: true,
    probe: { accounts: db.accounts.length, projects: db.projects.length, deadlinesChanged: changed },
    signal: error ? { error: error.message } : data,
    appStateRows: st.error ? { error: st.error.message } : st.count,
  }), { headers: h });
});
