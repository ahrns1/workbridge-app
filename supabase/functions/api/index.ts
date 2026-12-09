// Edge Function "api"(설계 09 문서 2절, 4절, 14절). 브라우저의 읽기와 명령 실행을 받는다.
// - 실행자는 브라우저가 정하지 않는다. 로그인 토큰의 메일로 Db 계정을 찾는다.
// - 저장은 버전 비교(update ... where version = 읽은 값)와 재시도 최대 12회, 무작위 기다림(설계 9절의 3회에서 늘림: 동시 20건 시험에서 3회는 14건 실패).
// - 응답의 Db는 redact로 거른다. 서버 전용 명령(payContract)은 여기서 받지 않는다.
// 비밀 값(환경변수): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY(자동), TEST_TOOLS("on"이면 시험 도구), TEST_PASSWORD, SEED_TOKEN.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { buildSeed, DomainError, E, isCommandName, kstYmd, redact, runCommand, SERVER_INTERNAL, type CommandContext } from "../_shared/domain.js";

const ORIGINS = ["https://ahrns1.github.io", "http://localhost:3000"];
const TEST_TOOLS = Deno.env.get("TEST_TOOLS") === "on";
const MAX_TRY = 12;
/** 저장 충돌 뒤 다시 읽기 전 기다림. 동시에 다시 부딪히지 않게 무작위로 늘린다 */
const backoff = (i: number) => new Promise((r) => setTimeout(r, Math.random() * 50 * (i + 1)));

type Db = ReturnType<typeof buildSeed>;
interface State { version: number; db: Db; offset: number }

function headers(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-seed-token",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

const admin = (): SupabaseClient =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

/** app_state 한 행을 읽는다. 없으면 예시 데이터로 첫 행을 만든다. */
async function load(sb: SupabaseClient): Promise<State> {
  const { data, error } = await sb.from("app_state").select("version, data, clock_offset").eq("id", 1).maybeSingle();
  if (error) throw new Error(`app_state 읽기 실패: ${error.message}`);
  if (data?.data) return { version: data.version, db: data.data as Db, offset: Number(data.clock_offset) };
  const db = buildSeed(Date.now());
  const ins = await sb.from("app_state").insert({ id: 1, version: 1, data: db, clock_offset: 0 });
  if (ins.error && ins.error.code !== "23505") throw new Error(`app_state 첫 행 실패: ${ins.error.message}`);
  if (ins.error) return load(sb); // 동시에 다른 요청이 먼저 만들었다
  await signal(sb, 1);
  return { version: 1, db, offset: 0 };
}

/** 버전 비교 저장. 성공하면 새 버전, 다른 요청이 먼저 저장했으면 null */
async function save(sb: SupabaseClient, s: State, db: Db, offset = s.offset): Promise<number | null> {
  const next = s.version + 1;
  const { data, error } = await sb.from("app_state")
    .update({ version: next, data: db, clock_offset: offset, updated_at: new Date().toISOString() })
    .eq("id", 1).eq("version", s.version).select("version");
  if (error) throw new Error(`app_state 저장 실패: ${error.message}`);
  if (!data || data.length === 0) return null;
  await signal(sb, next);
  return next;
}

/** 변경 신호(state_signal). 브라우저는 이 버전이 오르면 read를 다시 부른다. */
async function signal(sb: SupabaseClient, version: number) {
  await sb.from("state_signal").update({ version }).eq("id", 1);
}

/** 로그인 토큰 → Db 계정 ID. 토큰이 없으면 null(손님). 토큰이 틀리거나 계정이 없으면 FORBIDDEN */
async function actorOf(sb: SupabaseClient, req: Request, db: Db): Promise<string | null> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || token.split(".").length !== 3) return null; // 공개 키(JWT 아님)만 왔으면 손님
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user?.email) return null; // 공개 키 JWT(anon)도 여기서 손님으로
  const a = E.accountByEmail(db, data.user.email);
  if (!a) throw new DomainError("FORBIDDEN", "Db에 없는 계정");
  return a.id;
}

const ctxOf = (offset: number): CommandContext => {
  const now = Date.now() + offset;
  return { now, today: kstYmd(now), server: true, testTools: TEST_TOOLS };
};

const view = (db: Db, actor: string | null) => redact(db, actor, { testTools: TEST_TOOLS, server: true });

/** 읽기: 기한 판정 뒤 바뀌면 저장(충돌이면 저장 없이 판정 결과만 보낸다, 설계 14절 4) */
async function read(sb: SupabaseClient, req: Request) {
  for (let i = 0; i < MAX_TRY; i++) {
    const s = await load(sb);
    const actor = await actorOf(sb, req, s.db);
    const db = structuredClone(s.db);
    const ctx = ctxOf(s.offset);
    if (!E.applyDeadlines(db, ctx.now)) return { ok: true, version: s.version, offset: s.offset, actor, db: view(db, actor) };
    const v = await save(sb, s, db);
    if (v !== null || i === MAX_TRY - 1) return { ok: true, version: v ?? s.version, offset: s.offset, actor, db: view(db, actor) };
  }
}

/** 명령 실행. requestKey가 같으면 첫 결과를 돌려준다(설계 14절 1). */
async function exec(sb: SupabaseClient, req: Request, body: { name?: unknown; args?: unknown; requestKey?: unknown }) {
  const name = body.name;
  if (!isCommandName(name) || SERVER_INTERNAL.has(name)) throw new DomainError("INVALID", "알 수 없는 명령");
  const raw = typeof body.requestKey === "string" && body.requestKey.length <= 200 ? body.requestKey : null;
  for (let i = 0; i < MAX_TRY; i++) {
    const s = await load(sb);
    const actor = await actorOf(sb, req, s.db);
    // 요청 키는 실행자마다 따로 센다. 남이 같은 키를 보내도 내 결과를 받지 못한다(비판적 사고 검수 5-e)
    const key = raw ? `exec:${actor ?? "guest"}:${raw}` : null;
    if (key && s.db.requestKeys[key] !== undefined) {
      return { ok: true, result: JSON.parse(s.db.requestKeys[key]), version: s.version, offset: s.offset, actor, db: view(s.db, actor) };
    }
    const db = structuredClone(s.db);
    // 브라우저 요청이므로 internal을 넣지 않는다(결제 우회 차단, 앱 커밋 d3347b7)
    const result = runCommand(db, actor, name, (body.args ?? {}) as never, ctxOf(s.offset));
    if (key) db.requestKeys[key] = JSON.stringify(result ?? null);
    const v = await save(sb, s, db);
    if (v !== null) return { ok: true, result: result ?? null, version: v, offset: s.offset, actor, db: view(db, actor) };
    await backoff(i);
  }
  throw new Error("저장 충돌이 계속됨");
}

/** 시각 이동(시험 도구, 운영자만). 모든 사람에게 같은 값이다(설계 4절) */
async function clock(sb: SupabaseClient, req: Request, body: { ms?: unknown; reset?: unknown }) {
  for (let i = 0; i < MAX_TRY; i++) {
    const s = await load(sb);
    const actor = await actorOf(sb, req, s.db);
    if (!TEST_TOOLS || s.db.accounts.find((a) => a.id === actor)?.role !== "operator") throw new DomainError("FORBIDDEN", "시험 도구는 운영자만");
    const offset = body.reset ? 0 : s.offset + Number(body.ms ?? 0);
    if (!Number.isFinite(offset)) throw new DomainError("INVALID", "시각 값");
    const db = structuredClone(s.db);
    E.applyDeadlines(db, Date.now() + offset);
    const v = await save(sb, s, db, offset);
    if (v !== null) return { ok: true, version: v, offset, actor, db: view(db, actor) };
    await backoff(i);
  }
  throw new Error("저장 충돌이 계속됨");
}

/** 시험 계정 만들기(설계 8절). Db 계정마다 Auth 사용자를 만든다. 메일 확인은 끝난 것으로 만든다(시험 주소는 메일을 못 받음) */
async function seedAuth(sb: SupabaseClient, req: Request) {
  const token = Deno.env.get("SEED_TOKEN");
  const password = Deno.env.get("TEST_PASSWORD");
  if (!TEST_TOOLS || !token || !password || req.headers.get("x-seed-token") !== token) throw new DomainError("FORBIDDEN", "시험 계정 만들기 권한 없음");
  const s = await load(sb);
  const existing = new Set<string>();
  for (let page = 1; page < 20; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    data.users.forEach((u) => u.email && existing.add(u.email.toLowerCase()));
    if (data.users.length < 200) break;
  }
  const made: string[] = [];
  for (const a of s.db.accounts) {
    if (!a.email || existing.has(a.email.toLowerCase())) continue;
    const { error } = await sb.auth.admin.createUser({ email: a.email, password, email_confirm: true });
    if (error) throw new Error(`${a.email}: ${error.message}`);
    made.push(a.email);
  }
  return { ok: true, made, total: s.db.accounts.length };
}

Deno.serve(async (req) => {
  const h = headers(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const origin = req.headers.get("origin");
  if (origin && !ORIGINS.includes(origin)) return new Response(JSON.stringify({ ok: false, code: "ORIGIN" }), { status: 403, headers: h });
  if (req.method !== "POST") return new Response(JSON.stringify({ ok: false, code: "METHOD" }), { status: 405, headers: h });
  try {
    const body = await req.json().catch(() => ({}));
    const sb = admin();
    const op = body?.op;
    const out = op === "read" ? await read(sb, req)
      : op === "exec" ? await exec(sb, req, body)
      : op === "clock" ? await clock(sb, req, body)
      : op === "seedAuth" ? await seedAuth(sb, req)
      : null;
    if (!out) return new Response(JSON.stringify({ ok: false, code: "INVALID" }), { status: 400, headers: h });
    return new Response(JSON.stringify(out), { headers: h });
  } catch (e) {
    if (e instanceof DomainError) return new Response(JSON.stringify({ ok: false, code: e.code, message: e.message }), { status: 200, headers: h });
    console.error(e);
    return new Response(JSON.stringify({ ok: false, code: "SERVER" }), { status: 500, headers: h });
  }
});
