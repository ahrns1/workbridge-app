// 서버판 통신(설계 09 문서 2절, 4절, 14절 1~3, 6). repository.ts만 이 파일을 부른다.
// - 읽기와 명령은 Edge Function "api" 하나로 보낸다. 실행자는 서버가 로그인 토큰으로 정한다.
// - 로그인은 Supabase Auth(메일, 비밀번호)를 fetch로 부른다. 세션은 탭마다 sessionStorage에 둔다(브라우저판과 같이 탭마다 따로).
// - 응답의 version이 들고 있는 값보다 작으면 버린다(늦게 온 읽기가 새 상태를 덮지 않게).
// - 변경 신호: 로그인한 사람은 state_signal 버전을 3초마다 묻고, 오르면 read를 다시 부른다. 손님은 15초마다 read.
import { DomainError, type Db } from "@/domain/types";

const KEY_AUTH = "wb:auth";
const SIGNAL_MS = 3000;
const GUEST_MS = 15000;

export interface ServerConfig { url: string; anonKey: string }
interface Auth { access_token: string; refresh_token: string; expires_at: number; email: string }
interface Snapshot { version: number; offset: number; actor: string | null; db: Db }
type Resp = { ok: boolean; code?: string; message?: string; version?: number; offset?: number; actor?: string | null; db?: Db; [k: string]: unknown };

/** 서버 오류 코드(도메인 오류 밖): 화면이 오류 상자를 고를 때 쓴다 */
export class ServerError extends Error {
  constructor(public code: string, message: string) { super(message); this.name = "ServerError"; }
}

export function createServerBackend(cfg: ServerConfig, emit: () => void) {
  let snap: Snapshot | null = null;
  let expired = false;
  let inflight: Promise<void> | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastPoll = 0;

  const auth = (): Auth | null => {
    if (typeof sessionStorage === "undefined") return null;
    try { return JSON.parse(sessionStorage.getItem(KEY_AUTH) ?? "null"); } catch { return null; }
  };
  const setAuth = (a: Auth | null) => {
    if (a) sessionStorage.setItem(KEY_AUTH, JSON.stringify(a)); else sessionStorage.removeItem(KEY_AUTH);
  };

  async function authCall(grant: "password" | "refresh_token", body: object): Promise<Auth> {
    const r = await fetch(`${cfg.url}/auth/v1/token?grant_type=${grant}`, {
      method: "POST", headers: { apikey: cfg.anonKey, "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    // 400만 메일이나 비밀번호 오류다. 429(요청 많음), 5xx, 토큰 없는 응답은 서버 오류로 나눈다(로그인 화면이 TX-CM-04를 보인다)
    if (r.status === 400) throw new DomainError("INVALID", "로그인 실패");
    if (!r.ok || !j.access_token) throw new ServerError(r.ok ? "AUTH_RESPONSE" : `AUTH_${r.status}`, "로그인 서버 오류");
    return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + Number(j.expires_in ?? 3600) * 1000, email: j.user?.email ?? "" };
  }

  /** 유효한 토큰. 만료 1분 전이면 갱신한다. 갱신이 실패하면 세션을 지우고 expired 표시(손님으로 떨어짐, 검수 5) */
  async function token(): Promise<string | null> {
    const a = auth();
    if (!a) return null;
    if (a.expires_at - 60_000 > Date.now()) return a.access_token;
    try {
      const n = await authCall("refresh_token", { refresh_token: a.refresh_token });
      setAuth({ ...n, email: a.email });
      return n.access_token;
    } catch {
      setAuth(null);
      expired = true;
      return null;
    }
  }

  /** 응답 적용. 낡은 version은 버린다 */
  function apply(j: Resp) {
    if (!j.db || typeof j.version !== "number") return;
    if (snap && j.version < snap.version) return;
    snap = { version: j.version, offset: Number(j.offset ?? 0), actor: j.actor ?? null, db: j.db };
    emit();
  }

  /** api 호출. 네트워크 오류는 같은 본문(같은 요청 키)으로 2번 더 보낸다 */
  async function call(body: Record<string, unknown>): Promise<Resp> {
    let last: unknown;
    for (let i = 0; i < 3; i++) {
      try {
        const t = await token();
        const r = await fetch(`${cfg.url}/functions/v1/api`, {
          method: "POST",
          headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) },
          body: JSON.stringify(body),
        });
        const j = (await r.json().catch(() => ({ ok: false, code: "SERVER" }))) as Resp;
        if (r.status >= 500) { last = new ServerError("SERVER", "서버 오류"); }
        else {
          apply(j);
          if (!j.ok) {
            const known = ["NOT_FOUND", "FORBIDDEN", "BAD_STATE", "INVALID", "DUPLICATE_EMAIL"];
            if (known.includes(j.code ?? "")) throw new DomainError(j.code as never, j.message ?? "");
            throw new ServerError(j.code ?? "SERVER", j.message ?? "");
          }
          return j;
        }
      } catch (e) {
        if (e instanceof DomainError || e instanceof ServerError) throw e;
        last = e; // 네트워크 오류
      }
      await new Promise((r) => setTimeout(r, 300 * (i + 1)));
    }
    throw last instanceof Error ? last : new ServerError("NETWORK", "연결 실패");
  }

  function refresh(): Promise<void> {
    if (!inflight) inflight = call({ op: "read" }).then(() => undefined).finally(() => { inflight = null; });
    return inflight;
  }

  async function poll() {
    const t = auth() ? await token() : null;
    if (!t) {
      if (Date.now() - lastPoll < GUEST_MS) return;
      lastPoll = Date.now();
      return refresh().catch(() => undefined);
    }
    const r = await fetch(`${cfg.url}/rest/v1/state_signal?id=eq.1&select=version`, { headers: { apikey: cfg.anonKey, authorization: `Bearer ${t}` } }).catch(() => null);
    const rows = r && r.ok ? await r.json().catch(() => []) : [];
    const v = Array.isArray(rows) && rows[0] ? Number(rows[0].version) : NaN;
    if (!snap || (Number.isFinite(v) && v > snap.version)) await refresh().catch(() => undefined);
  }

  return {
    isReady: () => snap !== null,
    db: (): Db => {
      if (!snap) { void refresh().catch(() => undefined); throw new ServerError("NOT_READY", "준비 전"); }
      return snap.db;
    },
    version: () => snap?.version ?? -1,
    offset: () => snap?.offset ?? 0,
    actor: () => snap?.actor ?? null,
    /** 토큰이 만료돼 손님으로 떨어졌는지(화면이 다시 로그인 안내를 보인다). 읽으면 지운다 */
    takeExpired: () => { const e = expired; expired = false; return e; },
    refresh,
    exec: async (name: string, args: unknown) => {
      const requestKey = crypto.randomUUID();
      const j = await call({ op: "exec", name, args, requestKey });
      return j.result;
    },
    op: (op: string, body: Record<string, unknown>) => call({ ...body, op }),
    signIn: async (email: string, password: string): Promise<string> => {
      const a = await authCall("password", { email: email.trim().toLowerCase(), password });
      setAuth(a);
      expired = false;
      snap = null; // 실행자가 바뀌므로 보이는 범위를 새로 받는다
      // 첫 read가 실패하면 세션을 남기지 않는다(화면은 실패를 보이는데 토큰이 남는 일을 막는다, 12-10 검수)
      try { await refresh(); } catch (e) { setAuth(null); throw e; }
      const id = snap ? (snap as Snapshot).actor : null;
      if (!id) { setAuth(null); throw new DomainError("FORBIDDEN", "계정 없음"); }
      return id;
    },
    signOut: async () => {
      const t = auth()?.access_token;
      setAuth(null);
      if (t) await fetch(`${cfg.url}/auth/v1/logout`, { method: "POST", headers: { apikey: cfg.anonKey, authorization: `Bearer ${t}` } }).catch(() => undefined);
      snap = null;
      await refresh().catch(() => undefined);
      emit();
    },
    start: () => {
      if (timer || typeof window === "undefined") return;
      void refresh().catch(() => undefined);
      timer = setInterval(() => void poll(), SIGNAL_MS);
      window.addEventListener("focus", onFocus);
    },
    stop: () => {
      if (timer) clearInterval(timer);
      timer = null;
      if (typeof window !== "undefined") window.removeEventListener("focus", onFocus);
    },
  };
  function onFocus() { void refresh().catch(() => undefined); }
}

export type ServerBackend = ReturnType<typeof createServerBackend>;
