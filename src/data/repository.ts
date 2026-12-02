// 저장소 창구(Repository). 화면은 이 파일의 함수만 부른다(개발 참고 1절).
// 이번 판: 기록은 localStorage("wb:data")에, 로그인 상태는 탭마다 sessionStorage("wb:session")에, 시각 이동 양은 localStorage("wb:clock")에 둔다.
// 나중에 실제 서버를 붙이면 이 파일의 구현만 바꾼다.

import * as E from "@/domain/engine";
import { DomainError, type Db } from "@/domain/types";
import { buildSeed, type SeedSet } from "./seed";

const KEY_DATA = "wb:data";
const KEY_CLOCK = "wb:clock";
const KEY_SESSION = "wb:session";

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Db | null = null;

const hasWindow = () => typeof window !== "undefined";

// ---------- 시계(시각 이동) ----------

export function clockOffset(): number {
  if (!hasWindow()) return 0;
  return Number(localStorage.getItem(KEY_CLOCK) || 0);
}
export function now(): number {
  return Date.now() + clockOffset();
}
export function today(): string {
  const d = new Date(now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
  if (!cache) cache = load();
  if (hasWindow() && E.applyDeadlines(cache, now())) save(cache);
  return cache;
}

/**
 * 쓰기. 쓰기 직전에 저장소를 다시 읽어 다른 탭의 변경 위에 적용한다(개발 참고 3절 여러 탭).
 * 명령이 오류를 던지면 아무것도 저장하지 않는다.
 */
export function mutate<T>(command: (db: Db, t: number) => T): T {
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
  return () => listeners.delete(l);
}

if (hasWindow()) {
  // 다른 탭의 변경을 받아 다시 그린다
  window.addEventListener("storage", (e) => {
    if (e.key === KEY_DATA || e.key === KEY_CLOCK || e.key === null) { cache = null; emit(); }
  });
}

/** 예시 데이터로 다시 채운다(테스트 도구). */
export function resetData(set: SeedSet = "기본") {
  const db = buildSeed(now(), set);
  save(db);
  cache = db;
  emit();
}

// ---------- 로그인 상태(탭마다 따로) ----------

export function currentUserId(): string | null {
  if (!hasWindow()) return null;
  return sessionStorage.getItem(KEY_SESSION);
}
export function loginAs(accountId: string) {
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
export function logout() {
  sessionStorage.removeItem(KEY_SESSION);
  emit();
}
