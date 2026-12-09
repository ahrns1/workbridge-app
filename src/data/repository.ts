// 저장소 창구(Repository). 화면은 이 파일의 함수만 부른다(개발 참고 1절).
// 이번 판: 기록은 localStorage("wb:data")에, 로그인 상태는 탭마다 sessionStorage("wb:session")에, 시각 이동 양은 localStorage("wb:clock")에 둔다.
// 서버판(설계 09 문서 2절): 빌드 환경변수 NEXT_PUBLIC_BACKEND=supabase이면 읽기와 명령을 Edge Function "api"로 보낸다(serverBackend.ts).
// 기본값은 local(위 브라우저 저장소). 화면은 두 모드에서 같은 함수(exec, signIn, clock, pay)를 부른다.

import * as E from "@/domain/engine";
import { DomainError, type Db } from "@/domain/types";
import { kstYmd } from "@/domain/kst";
import { buildSeed, type SeedSet } from "./seed";
import { runCommand, type ArgsOf, type CommandName, type ResultOf } from "@/domain/commands";
import { createServerBackend, ServerError, type ServerBackend, type ServerConfig } from "./serverBackend";

export { ServerError };
export type Backend = "local" | "supabase";
let backend: Backend = process.env.NEXT_PUBLIC_BACKEND === "supabase" ? "supabase" : "local";
let server: ServerBackend | null = backend === "supabase"
  ? createServerBackend({ url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "" }, () => emit())
  : null;
export const backendKind = (): Backend => backend;
/** 단위 시험 전용: 모드를 바꾼다 */
export function __setBackendForTest(kind: Backend, cfg?: ServerConfig) {
  server?.stop();
  backend = kind;
  server = kind === "supabase" ? createServerBackend(cfg ?? { url: "http://test", anonKey: "k" }, () => emit()) : null;
  cache = null;
}

const KEY_DATA = "wb:data";
const KEY_CLOCK = "wb:clock";
const KEY_SESSION = "wb:session";

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Db | null = null;

const hasWindow = () => typeof window !== "undefined";

// ---------- 시계(시각 이동) ----------

export function clockOffset(): number {
  if (server) return server.offset();
  if (!hasWindow()) return 0;
  return Number(localStorage.getItem(KEY_CLOCK) || 0);
}
export function now(): number {
  return Date.now() + clockOffset();
}
export function today(): string {
  return kstYmd(now());
}
/** 시각을 앞당긴다. 지난 기한으로 바뀐 상태는 되돌리지 않는다(개발 참고 4절). */
export function moveClock(ms: number) {
  localStorage.setItem(KEY_CLOCK, String(clockOffset() + ms));
  mutate(() => undefined);
}
/** 시각 이동 양만 0으로 돌린다. 기록은 그대로 둔다. */
export function resetClock() {
  localStorage.removeItem(KEY_CLOCK);
  emit();
}

// ---------- 기록 읽기와 쓰기 ----------

export class StorageError extends Error {}

function load(): Db {
  if (!hasWindow()) return buildSeed(Date.now());
  const raw = localStorage.getItem(KEY_DATA);
  if (raw) {
    try {
      const db = JSON.parse(raw) as Db;
      // 저장 형식이 바뀌면 예시 데이터로 다시 채운다(개발 참고 3절, E4)
      if (db.schemaVersion === E.SCHEMA_VERSION) return db;
    } catch {
      /* 깨진 기록은 예시 데이터로 다시 채운다 */
    }
  }
  const seeded = buildSeed(now());
  save(seeded);
  return seeded;
}

function save(db: Db) {
  try {
    localStorage.setItem(KEY_DATA, JSON.stringify(db));
  } catch (e) {
    throw new StorageError(e instanceof Error ? e.message : "저장 실패");
  }
}

function emit() {
  listeners.forEach((l) => l());
}

/** 현재 기록. 읽을 때마다 기한 규칙을 판정한다. */
export function read(): Db {
  if (server) return server.db(); // 기한 판정은 서버 read가 한다
  if (!cache) cache = load();
  if (hasWindow() && E.applyDeadlines(cache, now())) save(cache);
  return cache;
}

/**
 * 쓰기. 쓰기 직전에 저장소를 다시 읽어 다른 탭의 변경 위에 적용한다(개발 참고 3절 여러 탭).
 * 명령이 오류를 던지면 아무것도 저장하지 않는다.
 */
export function mutate<T>(command: (db: Db, t: number) => T): T {
  if (server) throw new ServerError("LOCAL_ONLY", "서버판에서는 exec를 쓴다");
  cache = null;
  const db = structuredClone(read());
  const result = command(db, now());
  E.applyDeadlines(db, now());
  save(db);
  cache = db;
  emit();
  return result;
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  server?.start();
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) server?.stop();
  };
}

/** 첫 기록을 받았는지. 브라우저판은 창이 있으면 늘 참, 서버판은 첫 read 응답 뒤 참 */
export function isReady(): boolean {
  return server ? server.isReady() : hasWindow();
}

/**
 * 명령 실행(설계 3절). 실행자는 브라우저판은 현재 로그인 계정, 서버판은 서버가 토큰으로 정한다.
 * 실패는 DomainError(또는 서버판의 ServerError)로 거부된다. 결과는 명령의 반환값이다.
 */
export async function exec<N extends CommandName>(name: N, args: ArgsOf<N>): Promise<ResultOf<N>> {
  if (server) return (await server.exec(name, args)) as ResultOf<N>;
  return mutate((db, t) => runCommand(db, currentUserId(), name, args, { now: t, today: kstYmd(t), server: false, testTools: true }));
}

/** 기록을 다시 받는다(서버판). 브라우저판은 다른 탭 변경을 다시 읽는다 */
export async function reload(): Promise<void> {
  if (server) return server.refresh();
  cache = null;
  emit();
}

/** 시각 이동(시험 도구). ms를 더하거나 reset으로 0 */
export async function clock(x: { ms: number } | { reset: true }): Promise<void> {
  if (server) { await server.op("clock", x); return; }
  if ("reset" in x) resetClock(); else moveClock(x.ms);
}

/** 가결제(서버판 전용, 설계 7절): payPrepare, payConfirm, payFail, payPending */
export async function pay(op: "payPrepare" | "payConfirm" | "payFail" | "payPending", body: Record<string, unknown>) {
  if (!server) throw new ServerError("LOCAL_ONLY", "가결제는 서버판에서만");
  return server.op(op, body);
}

/** 토큰이 만료돼 손님으로 떨어졌으면 한 번 참(화면이 다시 로그인 안내를 보인다) */
export function takeSessionExpired(): boolean {
  return server?.takeExpired() ?? false;
}

if (hasWindow()) {
  // 다른 탭의 변경을 받아 다시 그린다
  window.addEventListener("storage", (e) => {
    if (e.key === KEY_DATA || e.key === KEY_CLOCK || e.key === null) { cache = null; emit(); }
  });
}

/** 예시 데이터로 다시 채운다(테스트 도구). */
export function resetData(set: SeedSet = "기본") {
  if (server) throw new ServerError("LOCAL_ONLY", "서버판에서는 exec(\"resetData\")를 쓴다");
  const db = buildSeed(now(), set);
  save(db);
  cache = db;
  emit();
}

// ---------- 로그인 상태(탭마다 따로) ----------

export function currentUserId(): string | null {
  if (server) return server.actor();
  if (!hasWindow()) return null;
  return sessionStorage.getItem(KEY_SESSION);
}
export function loginAs(accountId: string) {
  if (server) throw new ServerError("LOCAL_ONLY", "서버판은 signIn(메일, 비밀번호)");
  E.getAccount(read(), accountId);
  sessionStorage.setItem(KEY_SESSION, accountId);
  emit();
}
/** 이메일로 로그인. 비밀번호는 저장하지 않으므로 형식만 화면에서 검사한다(개발 참고 3절). */
export function loginWithEmail(email: string): string {
  const a = read().accounts.find((x) => x.email === email.trim().toLowerCase());
  if (!a) throw new DomainError("NOT_FOUND", "계정 없음");
  loginAs(a.id);
  return a.id;
}
/** 메일과 비밀번호 로그인. 브라우저판은 비밀번호를 저장하지 않으므로 메일만 본다(개발 참고 3절) */
export async function signIn(email: string, password: string): Promise<string> {
  if (server) return server.signIn(email, password);
  return loginWithEmail(email);
}
export function logout() {
  if (server) { void server.signOut(); return; }
  sessionStorage.removeItem(KEY_SESSION);
  emit();
}
