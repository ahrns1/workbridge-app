// Edge Function "api"(설계 09 문서 2절, 4절, 14절). 브라우저의 읽기와 명령 실행을 받는다.
// - 실행자는 브라우저가 정하지 않는다. 로그인 토큰의 메일로 Db 계정을 찾는다.
// - 저장은 버전 비교(update ... where version = 읽은 값)와 재시도 최대 12회, 무작위 기다림(설계 9절의 3회에서 늘림: 동시 20건 시험에서 3회는 14건 실패).
// - 응답의 Db는 redact로 거른다. 서버 전용 명령(payContract)은 여기서 받지 않는다.
// 비밀 값(환경변수): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY(자동), TEST_TOOLS("on"이면 시험 도구), TEST_PASSWORD, SEED_TOKEN, TOSS_SECRET_KEY(가결제).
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

// ---------- 가결제(설계 09 문서 7절, 14절 5) ----------
// 순서: payPrepare(주문 준비) -> 브라우저 토스 결제창 -> payConfirm(승인) 또는 payFail(실패 복귀).
// 계약 반영은 payContract를 internal로 부른다. 요청 키는 `pay:<orderId>`라서 같은 주문은 한 번만 반영된다.
// 비밀 값: TOSS_SECRET_KEY(사용자가 대시보드에 직접 넣는다. 코드와 채팅에 쓰지 않는다).

/** 결제 전용 오류. 화면은 code로 오류 상자를 고른다(PAY_CONFIG: 설정 없음, PAY_APPLY: 승인됐지만 반영 실패) */
class PayError extends Error {
  constructor(public code: "PAY_CONFIG" | "PAY_APPLY", message: string) { super(message); }
}

type Order = { order_id: string; contract_id: string; amount: number; status: string; payment_key: string | null };

async function orderOf(sb: SupabaseClient, orderId: unknown): Promise<Order> {
  if (typeof orderId !== "string" || !/^[A-Za-z0-9_=-]{6,64}$/.test(orderId)) throw new DomainError("INVALID", "주문 번호");
  const { data, error } = await sb.from("orders").select("order_id, contract_id, amount, status, payment_key").eq("order_id", orderId).maybeSingle();
  if (error) throw new Error(`orders 읽기 실패: ${error.message}`);
  if (!data) throw new DomainError("NOT_FOUND", "주문 없음");
  return data as Order;
}

/** 주문의 계약을 찾고 실행자가 그 계약 클라이언트인지 본다. 운영자는 allowOperator일 때만 */
function contractFor(db: Db, actor: string | null, contractId: string, allowOperator = false) {
  if (!actor) throw new DomainError("FORBIDDEN", "로그인 필요");
  const c = db.contracts.find((x) => x.id === contractId);
  if (!c) throw new DomainError("NOT_FOUND", "계약 없음");
  const isOperator = db.accounts.find((a) => a.id === actor)?.role === "operator";
  if (c.clientId !== actor && !(allowOperator && isOperator)) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
  return c;
}

async function setOrder(sb: SupabaseClient, orderId: string, from: string[], patch: Record<string, unknown>): Promise<boolean> {
  const { data, error } = await sb.from("orders").update(patch).eq("order_id", orderId).in("status", from).select("order_id");
  if (error) throw new Error(`orders 저장 실패: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

/** 결제 결과를 계약에 반영한다(버전 비교 저장). 실행자는 계약 클라이언트로 고정한다. */
async function applyPay(sb: SupabaseClient, req: Request, order: Order, result: "성공" | "실패", resetTestFail = false) {
  for (let i = 0; i < MAX_TRY; i++) {
    const s = await load(sb);
    const actor = await actorOf(sb, req, s.db);
    const c = s.db.contracts.find((x) => x.id === order.contract_id);
    if (!c) throw new DomainError("NOT_FOUND", "계약 없음");
    const db = structuredClone(s.db);
    if (resetTestFail) db.nextPaymentFails = false;
    const r = runCommand(db, c.clientId, "payContract", { contractId: c.id, requestKey: `pay:${order.order_id}`, result }, { ...ctxOf(s.offset), internal: true });
    const v = await save(sb, s, db);
    if (v !== null) return { ok: true, result: r, version: v, offset: s.offset, actor, db: view(db, actor) };
    await backoff(i);
  }
  throw new Error("저장 충돌이 계속됨");
}

/** 1 준비: 금액은 서버가 계약 조건에서 정한다. 결제 대기 계약 하나에 준비 주문은 하나만 둔다 */
async function payPrepare(sb: SupabaseClient, req: Request, body: { contractId?: unknown }) {
  const s = await load(sb);
  const actor = await actorOf(sb, req, s.db);
  if (typeof body.contractId !== "string") throw new DomainError("INVALID", "계약 ID");
  const now = ctxOf(s.offset).now;
  const fresh = structuredClone(s.db);
  E.applyDeadlines(fresh, now); // 결제 기한이 지난 계약에는 주문을 만들지 않는다
  const c = contractFor(fresh, actor, body.contractId);
  if (c.status !== "결제 대기") throw new DomainError("BAD_STATE", `계약이 결제 대기가 아님: ${c.status}`);
  const amount = c.terms.amount ?? 0;
  if (!Number.isInteger(amount) || amount <= 0) throw new DomainError("INVALID", "계약 금액");
  const orderName = `워크브릿지 계약 ${c.id}`.slice(0, 100);
  const old = await sb.from("orders").select("order_id, amount").eq("contract_id", c.id).eq("status", "준비").maybeSingle();
  if (old.error) throw new Error(`orders 읽기 실패: ${old.error.message}`);
  if (old.data && old.data.amount === amount) return { ok: true, orderId: old.data.order_id, amount, orderName };
  if (old.data) await setOrder(sb, old.data.order_id, ["준비"], { status: "실패" }); // 금액이 바뀐 낡은 주문
  const orderId = `wb-${crypto.randomUUID()}`;
  const ins = await sb.from("orders").insert({ order_id: orderId, contract_id: c.id, amount, status: "준비" });
  if (ins.error?.code === "23505") return payPrepare(sb, req, body); // 동시에 다른 요청이 먼저 만들었다
  if (ins.error) throw new Error(`orders 저장 실패: ${ins.error.message}`);
  return { ok: true, orderId, amount, orderName };
}

/** 토스 승인 API. 성공(DONE)이면 "성공", 결제 거절이면 "실패". 설정 오류와 일시 오류는 던진다(주문 상태를 바꾸지 않는다) */
async function tossConfirm(order: Order, paymentKey: string, testFail: boolean): Promise<"성공" | "실패"> {
  const sk = Deno.env.get("TOSS_SECRET_KEY");
  if (!sk) throw new PayError("PAY_CONFIG", "결제 설정이 아직 없습니다(TOSS_SECRET_KEY)");
  const h: Record<string, string> = {
    "Authorization": `Basic ${btoa(`${sk}:`)}`,
    "Content-Type": "application/json",
    "Idempotency-Key": order.order_id,
  };
  // 시험 도구 "다음 결제 실패"는 토스 테스트 헤더로 카드 거절을 재현한다(테스트 키에서만 동작)
  if (testFail && sk.startsWith("test_")) h["TossPayments-Test-Code"] = "INVALID_REJECT_CARD";
  for (let i = 0; i < 3; i++) {
    const res = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST", headers: h, body: JSON.stringify({ paymentKey, orderId: order.order_id, amount: order.amount }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      if (j.status === "DONE" && j.orderId === order.order_id && j.totalAmount === order.amount) return "성공";
      throw new Error(`토스 승인 응답 불일치: ${j.status}`);
    }
    if (res.status === 409) { await backoff(i + 2); continue; } // IDEMPOTENT_REQUEST_PROCESSING: 다시 묻는다
    if (res.status === 401 || res.status === 403 || res.status >= 500) throw new Error(`토스 승인 ${res.status} ${j.code ?? ""}`);
    console.warn("토스 승인 거절", res.status, j.code);
    return "실패";
  }
  throw new Error("토스 승인 처리 중이 계속됨");
}

/** 3 승인: 복귀 쿼리의 paymentKey, orderId, amount. 금액이 주문과 다르면 거부한다 */
async function payConfirm(sb: SupabaseClient, req: Request, body: { orderId?: unknown; paymentKey?: unknown; amount?: unknown }) {
  const order = await orderOf(sb, body.orderId);
  const s = await load(sb);
  const actor = await actorOf(sb, req, s.db);
  contractFor(s.db, actor, order.contract_id, order.status === "승인됨-반영 실패");
  const done = (result: "성공" | "실패") => ({ ok: true, result, version: s.version, offset: s.offset, actor, db: view(s.db, actor) });
  if (order.status === "완료") return done("성공"); // 새로고침, 두 번 누름: 첫 결과
  if (order.status === "실패") return done("실패");
  if (order.status === "승인됨-반영 실패") return reapply(sb, req, order); // 토스 재승인 없이 명령만 다시
  if (typeof body.paymentKey !== "string" || body.paymentKey.length === 0 || body.paymentKey.length > 200) throw new DomainError("INVALID", "결제 키");
  if (Number(body.amount) !== order.amount) throw new DomainError("INVALID", "결제 금액이 주문과 다름");
  const testFail = TEST_TOOLS && s.db.nextPaymentFails === true;
  const result = await tossConfirm(order, body.paymentKey, testFail);
  if (result === "실패") {
    if (!(await setOrder(sb, order.order_id, ["준비"], { status: "실패" }))) return payConfirm(sb, req, body);
    return applyPay(sb, req, order, "실패", testFail);
  }
  // 승인 성공. 반영이 실패하면 주문을 "승인됨-반영 실패"로 두고 오류를 돌려준다(화면 오류 상자)
  let out;
  try {
    out = await applyPay(sb, req, order, "성공");
  } catch (e) {
    await setOrder(sb, order.order_id, ["준비"], { status: "승인됨-반영 실패", payment_key: body.paymentKey });
    if (e instanceof DomainError) throw new PayError("PAY_APPLY", `결제는 승인됐지만 계약 반영 실패: ${e.message}`);
    throw e;
  }
  // 계약은 이미 반영됐다. 주문 기록 갱신이 실패해도 성공으로 돌려준다(검수 2026-12-09 지적 1).
  // 주문이 "준비"로 남아도 같은 주문의 다음 승인은 토스 멱등 키와 요청 키 pay:<orderId>로 중복 반영되지 않는다.
  await markDone(sb, order.order_id, ["준비", "승인됨-반영 실패"], { status: "완료", payment_key: body.paymentKey });
  return out;
}

/** 반영 성공 뒤 주문을 "완료"로. 3번까지 시도하고 그래도 실패하면 로그만 남긴다(계약 반영 결과를 뒤집지 않는다, 검수 2026-12-09 대안) */
async function markDone(sb: SupabaseClient, orderId: string, from: string[], patch: Record<string, unknown>) {
  for (let i = 0; i < 3; i++) {
    try { await setOrder(sb, orderId, from, patch); return; } catch (e) {
      if (i === 2) console.error("주문 완료 기록 실패", orderId, String(e)); else await backoff(i);
    }
  }
}

async function reapply(sb: SupabaseClient, req: Request, order: Order) {
  let out;
  try {
    out = await applyPay(sb, req, order, "성공");
  } catch (e) {
    if (e instanceof DomainError) throw new PayError("PAY_APPLY", `계약 반영 다시 실패: ${e.message}`);
    throw e;
  }
  await markDone(sb, order.order_id, ["승인됨-반영 실패"], { status: "완료" });
  return out;
}

/** 4 실패 복귀: 준비 주문일 때만 실패로 바꾸고 N-19. 새로고침은 아무것도 바꾸지 않는다 */
async function payFail(sb: SupabaseClient, req: Request, body: { orderId?: unknown }) {
  const order = await orderOf(sb, body.orderId);
  const s = await load(sb);
  const actor = await actorOf(sb, req, s.db);
  contractFor(s.db, actor, order.contract_id);
  if (order.status !== "준비" || !(await setOrder(sb, order.order_id, ["준비"], { status: "실패" }))) {
    return { ok: true, result: order.status === "완료" ? "성공" : "실패", version: s.version, offset: s.offset, actor, db: view(s.db, actor) };
  }
  return applyPay(sb, req, order, "실패");
}

/** 운영자: 승인됐지만 반영 못 한 주문 목록. 각 주문은 payConfirm(orderId)로 다시 반영한다 */
async function payPending(sb: SupabaseClient, req: Request) {
  const s = await load(sb);
  const actor = await actorOf(sb, req, s.db);
  if (s.db.accounts.find((a) => a.id === actor)?.role !== "operator") throw new DomainError("FORBIDDEN", "운영자만");
  const { data, error } = await sb.from("orders").select("order_id, contract_id, amount, created_at").eq("status", "승인됨-반영 실패").order("created_at");
  if (error) throw new Error(error.message);
  return { ok: true, orders: data ?? [] };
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
      : op === "payPrepare" ? await payPrepare(sb, req, body)
      : op === "payConfirm" ? await payConfirm(sb, req, body)
      : op === "payFail" ? await payFail(sb, req, body)
      : op === "payPending" ? await payPending(sb, req)
      : null;
    if (!out) return new Response(JSON.stringify({ ok: false, code: "INVALID" }), { status: 400, headers: h });
    return new Response(JSON.stringify(out), { headers: h });
  } catch (e) {
    if (e instanceof DomainError || e instanceof PayError) return new Response(JSON.stringify({ ok: false, code: e.code, message: e.message }), { status: 200, headers: h });
    console.error(e);
    return new Response(JSON.stringify({ ok: false, code: "SERVER" }), { status: 500, headers: h });
  }
});
