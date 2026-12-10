import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as R from "@/data/repository";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";
import { DomainError } from "@/domain/types";

// 설계 09 문서 14절 1~3, 비판적 사고 검수 5: repository의 두 모드(브라우저판, 서버판)
const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const seed = () => buildSeed(NOW, "모집 중 0개");

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { R.__setBackendForTest("local"); vi.unstubAllGlobals(); });

describe("브라우저판 exec와 signIn", () => {
  it("현재 로그인 계정으로 명령을 실행하고 저장한다", async () => {
    R.__setBackendForTest("local");
    R.resetData("모집 중 0개");
    expect(await R.signIn(T.client1.email!, "아무거나")).toBe(T.client1.id);
    const pid = await R.exec("saveProjectDraft", { input: { title: "초안" } });
    expect(R.read().projects.find((p) => p.id === pid)?.clientId).toBe(T.client1.id);
  });
  it("명령이 실패하면 거부되고 아무것도 저장하지 않는다", async () => {
    R.__setBackendForTest("local");
    R.resetData("모집 중 0개");
    R.loginAs(T.partner1.id);
    const before = localStorage.getItem("wb:data");
    await expect(R.exec("closeRecruit", { projectId: "없음" })).rejects.toBeInstanceOf(DomainError);
    expect(localStorage.getItem("wb:data")).toBe(before);
  });
});

type Call = { url: string; body: Record<string, unknown>; headers: Record<string, string> };
function fakeServer(handler: (c: Call, i: number) => Response | Promise<Response>) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    const c = { url, body: JSON.parse((init.body as string) ?? "{}"), headers: (init.headers ?? {}) as Record<string, string> };
    calls.push(c);
    return handler(c, calls.length - 1);
  }));
  return calls;
}
const json = (j: unknown, status = 200) => new Response(JSON.stringify(j), { status, headers: { "content-type": "application/json" } });

describe("서버판", () => {
  it("첫 응답 전에는 준비 전이고, read 뒤 기록을 들고 있다", async () => {
    const db = seed();
    fakeServer(() => json({ ok: true, version: 5, offset: 0, actor: null, db }));
    R.__setBackendForTest("supabase");
    expect(R.isReady()).toBe(false);
    expect(() => R.read()).toThrow(R.ServerError);
    await R.reload();
    expect(R.isReady()).toBe(true);
    expect(R.read().projects.length).toBe(db.projects.length);
    expect(() => R.mutate(() => 1)).toThrow(R.ServerError);
  });

  it("늦게 온 낡은 응답은 버린다(14절 3)", async () => {
    const newer = seed(); newer.nextPaymentFails = true;
    const older = seed(); older.nextPaymentFails = false;
    let n = 0;
    fakeServer(() => json(n++ === 0 ? { ok: true, version: 9, db: newer, actor: null } : { ok: true, version: 4, db: older, actor: null }));
    R.__setBackendForTest("supabase");
    await R.reload();
    expect(R.read().nextPaymentFails).toBe(true);
    await R.reload();
    expect(R.read().nextPaymentFails).toBe(true);
  });

  it("네트워크 오류 재시도는 같은 요청 키를 쓰고, 응답의 기록을 바로 반영한다(14절 1, 2)", async () => {
    const after = seed(); after.nextPaymentFails = true;
    const calls = fakeServer((c, i) => {
      if (i === 0) throw new TypeError("Failed to fetch");
      return json({ ok: true, result: "p-1", version: 7, actor: T.client1.id, db: after });
    });
    R.__setBackendForTest("supabase");
    const r = await R.exec("saveProjectDraft", { input: { title: "x" } });
    expect(r).toBe("p-1");
    expect(calls).toHaveLength(2);
    expect(calls[0].body.requestKey).toBeTypeOf("string");
    expect(calls[1].body.requestKey).toBe(calls[0].body.requestKey);
    expect(calls[1].body).toMatchObject({ op: "exec", name: "saveProjectDraft" });
    expect(R.currentUserId()).toBe(T.client1.id);
    expect(R.read().nextPaymentFails).toBe(true);
  });

  it("도메인 오류는 DomainError, 결제 반영 실패는 ServerError로 거부한다", async () => {
    let code = "BAD_STATE";
    fakeServer(() => json({ ok: false, code, message: "m" }));
    R.__setBackendForTest("supabase");
    await expect(R.exec("closeRecruit", { projectId: "p" })).rejects.toMatchObject({ name: "DomainError", code: "BAD_STATE" });
    code = "PAY_APPLY";
    await expect(R.pay("payConfirm", { orderId: "wb-123456" })).rejects.toMatchObject({ name: "ServerError", code: "PAY_APPLY" });
  });

  it("브라우저가 보낸 본문에 실행자 ID를 넣지 않는다", async () => {
    const calls = fakeServer(() => json({ ok: true, result: null, version: 1, actor: null, db: seed() }));
    R.__setBackendForTest("supabase");
    await R.exec("markNotificationsRead", {} as never);
    expect(Object.keys(calls[0].body).sort()).toEqual(["args", "name", "op", "requestKey"]);
  });

  it("로그인하면 토큰을 붙이고, 만료 뒤 갱신이 실패하면 손님으로 떨어지고 한 번 알린다(검수 5)", async () => {
    const db = seed();
    const calls = fakeServer((c) => {
      if (c.url.includes("grant_type=password")) return json({ access_token: "tok1", refresh_token: "r1", expires_in: 3600, user: { email: "client1@test.workbridge" } });
      if (c.url.includes("grant_type=refresh_token")) return json({ error: "invalid" }, 400);
      const authed = Boolean(c.headers.authorization);
      return json({ ok: true, version: 1, actor: authed ? T.client1.id : null, db });
    });
    R.__setBackendForTest("supabase");
    expect(await R.signIn("Client1@test.workbridge ", "pw")).toBe(T.client1.id);
    const login = calls.find((c) => c.url.includes("grant_type=password"))!;
    expect(login.body).toEqual({ email: "client1@test.workbridge", password: "pw" });
    expect(calls.at(-1)!.headers.authorization).toBe("Bearer tok1");
    // 토큰 만료로 만든다
    const a = JSON.parse(sessionStorage.getItem("wb:auth")!);
    sessionStorage.setItem("wb:auth", JSON.stringify({ ...a, expires_at: Date.now() - 1 }));
    await R.reload();
    expect(calls.at(-1)!.headers.authorization).toBeUndefined();
    expect(R.currentUserId()).toBeNull();
    expect(R.takeSessionExpired()).toBe(true);
    expect(R.takeSessionExpired()).toBe(false);
    expect(sessionStorage.getItem("wb:auth")).toBeNull();
  });

  it("서버 계정이 없는 로그인은 세션을 남기지 않는다", async () => {
    fakeServer((c) => c.url.includes("/auth/") ? json({ access_token: "t", refresh_token: "r", expires_in: 3600 }) : json({ ok: true, version: 1, actor: null, db: seed() }));
    R.__setBackendForTest("supabase");
    await expect(R.signIn("x@test.workbridge", "pw")).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(sessionStorage.getItem("wb:auth")).toBeNull();
  });

  it("로그인: 400은 DomainError, 429와 5xx와 토큰 없는 응답은 ServerError로 나누고 세션을 남기지 않는다", async () => {
    let res: () => Response = () => json({ error: "invalid_grant" }, 400);
    fakeServer(() => res());
    R.__setBackendForTest("supabase");
    await expect(R.signIn("a@test.workbridge", "pw")).rejects.toMatchObject({ name: "DomainError", code: "INVALID" });
    res = () => json({ error: "over_request_rate_limit" }, 429);
    await expect(R.signIn("a@test.workbridge", "pw")).rejects.toMatchObject({ name: "ServerError", code: "AUTH_429" });
    res = () => new Response("x", { status: 503 });
    await expect(R.signIn("a@test.workbridge", "pw")).rejects.toMatchObject({ name: "ServerError", code: "AUTH_503" });
    res = () => json({});
    await expect(R.signIn("a@test.workbridge", "pw")).rejects.toMatchObject({ name: "ServerError", code: "AUTH_RESPONSE" });
    expect(sessionStorage.getItem("wb:auth")).toBeNull();
  });

  it("로그인 뒤 첫 read가 서버 오류면 ServerError로 거부하고 세션을 남기지 않는다", async () => {
    fakeServer((c) => c.url.includes("/auth/") ? json({ access_token: "t", refresh_token: "r", expires_in: 3600 }) : new Response("x", { status: 503 }));
    R.__setBackendForTest("supabase");
    await expect(R.signIn("a@test.workbridge", "pw")).rejects.toMatchObject({ name: "ServerError" });
    expect(sessionStorage.getItem("wb:auth")).toBeNull();
  });

  it("가결제는 브라우저판에서 거부한다", async () => {
    R.__setBackendForTest("local");
    await expect(R.pay("payPrepare", { contractId: "c" })).rejects.toMatchObject({ code: "LOCAL_ONLY" });
  });
});
