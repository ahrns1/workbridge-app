// 상태 전이 엔진. 순수 함수만 둔다(화면과 저장소에 의존하지 않는다).
// 정본: 기획 저장소 00_유저플로우_개요.md 7.1(프로젝트), 7.2(지원), 05_계약_결제.md "계약 상태 전이", 04_알림.md 이벤트 표.
// 모든 명령은 db 사본을 받아 바꾼 뒤 돌려준다. 호출하는 쪽(Repository)이 저장한다.

import { kstEndOfDay, kstYmd } from "./kst";
import { TEST_VALUES } from "./testValues";
import {
  type Account, type Application, type CancelType, type Contract, type Db, type Message, type Project, type Review, type Role, type TestMail,
  DomainError,
} from "./types";

export const SCHEMA_VERSION = 2;

export function emptyDb(): Db {
  return {
    schemaVersion: SCHEMA_VERSION, seq: 1, accounts: [], projects: [], applications: [], contracts: [],
    payments: [], settlements: [], reviews: [], notifications: [], messages: [], favorites: [], mails: [], requestKeys: {}, nextPaymentFails: false,
  };
}

// ---------- 공통 도움 함수 ----------

export function nextId(db: Db, prefix: string): string {
  const id = `${prefix}-${db.seq}`;
  db.seq += 1;
  return id;
}

function must<T>(v: T | undefined | null, what: string): T {
  if (v === undefined || v === null) throw new DomainError("NOT_FOUND", `${what} 없음`);
  return v;
}

export const getAccount = (db: Db, id: string) => must(db.accounts.find((a) => a.id === id), "계정");
export const getProject = (db: Db, id: string) => must(db.projects.find((p) => p.id === id), "프로젝트");
export const getApplication = (db: Db, id: string) => must(db.applications.find((a) => a.id === id), "지원서");
export const getContract = (db: Db, id: string) => must(db.contracts.find((c) => c.id === id), "계약");

function requireRole(db: Db, actorId: string, role: Role): Account {
  const a = getAccount(db, actorId);
  if (a.role !== role) throw new DomainError("FORBIDDEN", `${role} 역할이 아님`);
  return a;
}

function requireOwnerClient(db: Db, actorId: string, p: Project) {
  if (p.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 프로젝트의 클라이언트가 아님");
}

function requireState<S extends string>(cur: S, allowed: readonly S[], what: string) {
  if (!allowed.includes(cur)) throw new DomainError("BAD_STATE", `${what} 상태 ${cur}에서는 할 수 없음`);
}

/** 알림 기록을 남긴다(04 이벤트 ID). */
export function notify(db: Db, userIds: string[], eventId: string, targetType: "project" | "application" | "contract" | "account", targetId: string, now: number) {
  for (const userId of new Set(userIds)) {
    // 04 중요도 규칙: 마케팅 알림(N-06)은 마케팅 수신이 꺼져 있으면 보내지 않고 알림함에도 저장하지 않는다.
    if (eventId === "N-06" && !prefsOf(db.accounts.find((a) => a.id === userId)).marketing) continue;
    db.notifications.push({ id: nextId(db, "n"), userId, eventId, targetType, targetId, createdAt: now, readAt: null });
  }
}

/** 알림 설정 값(H-26). 일반 알림은 기본 켜짐, 마케팅 알림은 설정이 없으면 마케팅 수신 동의를 따른다. */
export function prefsOf(a: Account | undefined): { general: boolean; marketing: boolean } {
  return { general: a?.notifPrefs?.general ?? true, marketing: a?.notifPrefs?.marketing ?? !!a?.consent?.marketing };
}

/** 유효한 지원자 = 지원 상태가 "제출됨"(00 7.1 참고) */
export const validApplications = (db: Db, projectId: string) =>
  db.applications.filter((a) => a.projectId === projectId && a.status === "제출됨");

const draftApplications = (db: Db, projectId: string) =>
  db.applications.filter((a) => a.projectId === projectId && a.status === "임시 저장");

/** R-01: 지원서 임시 저장을 지우고 작성자에게 N-35 */
function deleteDrafts(db: Db, projectId: string, now: number) {
  for (const d of draftApplications(db, projectId)) {
    notify(db, [d.partnerId], "N-35", "project", projectId, now);
  }
  db.applications = db.applications.filter((a) => !(a.projectId === projectId && a.status === "임시 저장"));
}

/** 00 7.1: 모집 마감 상태에서 유효한 지원자가 0명이면 무지원 종료(N-12) */
function endIfNoApplicants(db: Db, p: Project, now: number) {
  if (p.status === "모집 마감" && validApplications(db, p.id).length === 0) {
    p.status = "무지원 종료";
    p.updatedAt = now;
    notify(db, [p.clientId], "N-12", "project", p.id, now);
  }
}

function idempotent(db: Db, key: string | undefined, run: () => string): string {
  if (key && db.requestKeys[key] !== undefined) return db.requestKeys[key];
  const r = run();
  if (key) db.requestKeys[key] = r;
  return r;
}

// ---------- 프로젝트(00 7.1, 02) ----------

export interface ProjectInput {
  title: string; category: string; workType: "외주" | "상주" | ""; description: string; skills: string[];
  fileNames: string[]; budget: Project["budget"]; period: string; workMode: string; recruitDeadline: string;
}

export type ProjectField = keyof ProjectInput;

/** 02 단계 표: 단계별 필수 항목. 예산 필수 여부는 미확정이라 검사하지 않는다([미확정 예산 필수]). */
export function validateProjectStep(input: Partial<ProjectInput>, step: 1 | 2 | 3, today: string): ProjectField[] {
  const bad: ProjectField[] = [];
  if (step === 1) {
    if (!input.title?.trim()) bad.push("title");
    if (!input.category?.trim()) bad.push("category");
    if (!input.workType) bad.push("workType");
  }
  if (step === 2) {
    if (!input.description?.trim()) bad.push("description");
  }
  if (step === 3) {
    if (!input.period?.trim()) bad.push("period");
    if (!input.workMode?.trim()) bad.push("workMode");
    // 02 단계 표 3행: 모집 마감일이 오늘 뒤인지 확인한다
    if (!input.recruitDeadline || !(input.recruitDeadline > today)) bad.push("recruitDeadline");
  }
  return bad;
}

export function saveProjectDraft(db: Db, actorId: string, input: Partial<ProjectInput>, now: number, projectId?: string): string {
  requireRole(db, actorId, "client");
  if (projectId) {
    const p = getProject(db, projectId);
    requireOwnerClient(db, actorId, p);
    requireState(p.status, ["임시 저장", "보완 요청"] as const, "프로젝트");
    Object.assign(p, input, { updatedAt: now });
    return p.id;
  }
  const p: Project = {
    id: nextId(db, "p"), clientId: actorId, status: "임시 저장", title: "", category: "", workType: "", description: "",
    skills: [], fileNames: [], budget: { kind: "none" }, period: "", workMode: "", recruitDeadline: "", reviewNote: "",
    createdAt: now, updatedAt: now, ...input,
  };
  db.projects.push(p);
  return p.id;
}

/** 00 7.1: 임시 저장 -> 검수 중(제출), 보완 요청 -> 검수 중(다시 제출). 알림 없음. */
export function submitProject(db: Db, actorId: string, projectId: string, now: number, today: string) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["임시 저장", "보완 요청"] as const, "프로젝트");
  const bad = ([1, 2, 3] as const).flatMap((s) => validateProjectStep(p, s, today));
  if (bad.length) throw new DomainError("INVALID", `입력 오류: ${bad.join(", ")}`);
  p.status = "검수 중";
  p.reviewNote = "";
  p.updatedAt = now;
}

/** 00 7.1: 임시 저장 상태에서 작성 내용을 지운다. */
export function deleteProjectDraft(db: Db, actorId: string, projectId: string) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["임시 저장"] as const, "프로젝트");
  db.projects = db.projects.filter((x) => x.id !== projectId);
}

/** 02 예외 "공개 뒤 수정": 핵심 조건은 예산과 기간이다(N-05 대상). */
const coreOf = (p: { budget: Project["budget"]; period: string }) => JSON.stringify([p.budget.kind, p.budget.min ?? null, p.budget.max ?? null, p.period.trim()]);

/**
 * 02 예외 "클라이언트가 공개 뒤 프로젝트를 수정한다": 모집 중일 때만 수정한다. 유효한 지원자가 있고 핵심 조건(예산, 기간)이 바뀌면
 * 그 지원자에게 N-05를 보낸다. 핵심 조건이 아닌 항목만 바뀌면 알리지 않는다. 등록 검수는 다시 거치지 않는다(기획에서 확정할 것, 이번 판 가정).
 */
export function editOpenProject(db: Db, actorId: string, projectId: string, input: ProjectInput, now: number) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["모집 중"] as const, "프로젝트");
  const today = ymdOf(now);
  const bad = ([1, 2, 3] as const).flatMap((s) => validateProjectStep(input, s, today));
  if (bad.length) throw new DomainError("INVALID", `입력 오류: ${bad.join(", ")}`);
  const core = coreOf(p) !== coreOf(input);
  Object.assign(p, input, { updatedAt: now });
  if (core) notify(db, validApplications(db, p.id).map((a) => a.partnerId), "N-05", "project", p.id, now);
}

const ymdOf = (t: number) => kstYmd(t);

/** 02 단계 표 2행: 파일 형식과 크기 확인. 통과하면 null, 아니면 이유(시험용 값, 확인 항목 B3-7). */
export function validateUpload(name: string, size: number): null | "형식" | "크기" {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (!(TEST_VALUES.fileExts as readonly string[]).includes(ext)) return "형식";
  return size > TEST_VALUES.fileMaxBytes ? "크기" : null;
}

/** R-01: 다시 들어왔을 때 이어 쓰기를 물을 임시 저장 프로젝트(가장 최근 것). 없으면 null. */
export function latestProjectDraft(db: Db, clientId: string): Project | null {
  return db.projects.filter((p) => p.clientId === clientId && p.status === "임시 저장").sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;
}

/** 00 7.1: 운영자 등록 검수(이번 판은 테스트 도구가 대신한다). */
export function reviewProject(db: Db, actorId: string, projectId: string, decision: "통과" | "보완 요청" | "반려", note: string, now: number) {
  requireRole(db, actorId, "operator");
  const p = getProject(db, projectId);
  requireState(p.status, ["검수 중"] as const, "프로젝트");
  // 보완 요청과 반려는 사유를 알린다(02 예외 4~5행). 사유가 비면 판정하지 않는다(H-31 입력 오류 TX-H31-19).
  if (decision !== "통과" && !note.trim()) throw new DomainError("INVALID", "입력 오류: note");
  p.updatedAt = now;
  if (decision === "통과") {
    p.status = "모집 중";
    notify(db, [p.clientId], "N-04", "project", p.id, now);
    const matched = db.accounts.filter((a) => a.role === "partner" && a.profile.category === p.category).map((a) => a.id);
    notify(db, matched, "N-06", "project", p.id, now);
  } else if (decision === "보완 요청") {
    p.status = "보완 요청";
    p.reviewNote = note;
    notify(db, [p.clientId], "N-02", "project", p.id, now);
  } else {
    p.status = "반려";
    p.reviewNote = note;
    notify(db, [p.clientId], "N-03", "project", p.id, now);
  }
}

/** 00 7.1: 모집 중 -> 모집 마감(클라이언트가 마감하거나 모집 마감일이 됨). 유효 지원자 0명이면 N-11 없이 무지원 종료(N-12). */
export function closeRecruit(db: Db, projectId: string, now: number, actorId?: string) {
  const p = getProject(db, projectId);
  if (actorId) requireOwnerClient(db, actorId, p);
  requireState(p.status, ["모집 중"] as const, "프로젝트");
  p.status = "모집 마감";
  p.updatedAt = now;
  deleteDrafts(db, p.id, now);
  if (validApplications(db, p.id).length === 0) endIfNoApplicants(db, p, now);
  else notify(db, [p.clientId], "N-11", "project", p.id, now);
}

/** 00 7.1과 8절 권한 표: 프로젝트 취소는 "진행 중"이 되기 전에만. */
export function cancelProject(db: Db, actorId: string, projectId: string, now: number) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["검수 중", "보완 요청", "모집 중", "모집 마감", "계약 중"] as const, "프로젝트");
  const before = p.status;
  if (before === "계약 중") {
    // 00 7.1: 시스템이 계약을 C-03으로 취소한다(N-28)
    const c = db.contracts.find((x) => x.projectId === p.id && (x.status === "서명 대기" || x.status === "결제 대기"));
    if (c) cancelContractCore(db, c, "C-03", now, false);
  }
  if (before === "모집 중" || before === "모집 마감" || before === "계약 중") {
    const valid = validApplications(db, p.id);
    for (const a of valid) { a.status = "지원 종료"; a.updatedAt = now; }
    // N-33: 그 프로젝트의 유효한 지원자(04)
    notify(db, valid.map((a) => a.partnerId), "N-33", "project", p.id, now);
    deleteDrafts(db, p.id, now);
  }
  p.status = "프로젝트 취소";
  p.updatedAt = now;
}

// ---------- 지원(00 7.2, 03) ----------

export interface ApplicationInput { proposedAmount: number | null; period: string; message: string; portfolioNames: string[] }

/** 03 단계 표 4행. 제안 금액 필수 여부는 미확정이라 검사하지 않는다([미확정 제안 금액 필수]). */
export function validateApplication(input: Partial<ApplicationInput>): (keyof ApplicationInput)[] {
  const bad: (keyof ApplicationInput)[] = [];
  if (!input.period?.trim()) bad.push("period");
  if (!input.message?.trim() || input.message.length > TEST_VALUES.messageMaxChars) bad.push("message");
  return bad;
}

/** R-01: 지원서 임시 저장. 모집 중 프로젝트에만. */
export function saveApplicationDraft(db: Db, actorId: string, projectId: string, input: Partial<ApplicationInput>, now: number): string {
  requireRole(db, actorId, "partner");
  const p = getProject(db, projectId);
  requireState(p.status, ["모집 중"] as const, "프로젝트");
  const existing = db.applications.find((a) => a.projectId === projectId && a.partnerId === actorId);
  if (existing) {
    requireState(existing.status, ["임시 저장"] as const, "지원서");
    Object.assign(existing, input, { updatedAt: now });
    return existing.id;
  }
  const a: Application = {
    id: nextId(db, "a"), projectId, partnerId: actorId, status: "임시 저장", proposedAmount: null, period: "", message: "",
    portfolioNames: [], submittedAt: null, updatedAt: now, ...input,
  };
  db.applications.push(a);
  return a.id;
}

/** 00 7.2: 임시 저장 -> 제출됨(N-08). 03 5행: 같은 프로젝트 두 번째 제출을 막는다(R-05). */
export function submitApplication(db: Db, actorId: string, projectId: string, input: Partial<ApplicationInput>, now: number, requestKey?: string): string {
  return idempotent(db, requestKey, () => {
    const id = saveApplicationDraft(db, actorId, projectId, input, now);
    const a = getApplication(db, id);
    const bad = validateApplication(a);
    if (bad.length) throw new DomainError("INVALID", `입력 오류: ${bad.join(", ")}`);
    a.status = "제출됨";
    a.submittedAt = now;
    a.updatedAt = now;
    notify(db, [getProject(db, projectId).clientId], "N-08", "application", a.id, now);
    return a.id;
  });
}

/** 00 7.2: 제출됨 -> 지원 취소(N-09). 선정 뒤에는 취소할 수 없다. */
export function withdrawApplication(db: Db, actorId: string, applicationId: string, now: number) {
  const a = getApplication(db, applicationId);
  if (a.partnerId !== actorId) throw new DomainError("FORBIDDEN", "그 지원서의 파트너가 아님");
  requireState(a.status, ["제출됨"] as const, "지원서");
  a.status = "지원 취소";
  a.updatedAt = now;
  const p = getProject(db, a.projectId);
  notify(db, [p.clientId], "N-09", "application", a.id, now);
  endIfNoApplicants(db, p, now);
}

export function toggleFavorite(db: Db, actorId: string, projectId: string): boolean {
  requireRole(db, actorId, "partner");
  getProject(db, projectId);
  const i = db.favorites.findIndex((f) => f.partnerId === actorId && f.projectId === projectId);
  if (i >= 0) { db.favorites.splice(i, 1); return false; }
  db.favorites.push({ partnerId: actorId, projectId });
  return true;
}

/** 관심 프로젝트 저장과 해제(03 흐름도). 이미 그 상태면 아무것도 바꾸지 않는다(다른 탭이 먼저 바꿔도 뒤집히지 않게). */
export function setFavorite(db: Db, actorId: string, projectId: string, on: boolean) {
  requireRole(db, actorId, "partner");
  getProject(db, projectId);
  const has = db.favorites.some((f) => f.partnerId === actorId && f.projectId === projectId);
  if (on && !has) db.favorites.push({ partnerId: actorId, projectId });
  if (!on && has) db.favorites = db.favorites.filter((f) => !(f.partnerId === actorId && f.projectId === projectId));
}

// ---------- 선정과 계약(05) ----------

/** 05 단계 표 2행: 미팅 요청(N-10). 상태 변화 없음. */
export function requestMeeting(db: Db, actorId: string, applicationId: string, now: number) {
  const a = getApplication(db, applicationId);
  requireOwnerClient(db, actorId, getProject(db, a.projectId));
  requireState(a.status, ["제출됨"] as const, "지원서");
  notify(db, [a.partnerId], "N-10", "application", a.id, now);
}

/** 00 7.1, 7.2, 05: 선정. 프로젝트 계약 중, 지원 선정, 계약 서명 대기(N-13). 모집 중이면 모집을 마감한다. */
export function selectApplicant(db: Db, actorId: string, applicationId: string, now: number): string {
  const a = getApplication(db, applicationId);
  const p = getProject(db, a.projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["모집 중", "모집 마감"] as const, "프로젝트");
  requireState(a.status, ["제출됨"] as const, "지원서");
  if (p.status === "모집 중") deleteDrafts(db, p.id, now); // R-01: 모집 마감이 되면 임시 저장을 지운다
  p.status = "계약 중";
  p.updatedAt = now;
  a.status = "선정";
  a.updatedAt = now;
  // 05 단계 표 4행: 프로젝트와 지원서 내용으로 초안을 채운다. 제안 금액을 금액 칸에 넣는다.
  const c: Contract = {
    id: nextId(db, "c"), projectId: p.id, applicationId: a.id, clientId: p.clientId, partnerId: a.partnerId,
    status: "서명 대기",
    terms: { scope: p.description, amount: a.proposedAmount, period: a.period || p.period, deliverables: "", dueDate: "", payMethod: "일괄" },
    createdAt: now, clientConfirmedAt: null, clientSignedAt: null, partnerSignedAt: null, bothSignedAt: null,
    changeRequests: [], cancelType: null, history: [{ at: now, event: "선정" }],
  };
  db.contracts.push(c);
  notify(db, [a.partnerId], "N-13", "contract", c.id, now);
  return c.id;
}

function requireParty(c: Contract, actorId: string) {
  if (c.clientId !== actorId && c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "계약 당사자가 아님");
}

const unsignedParties = (c: Contract) =>
  [c.clientSignedAt ? null : c.clientId, c.partnerSignedAt ? null : c.partnerId].filter(Boolean) as string[];

/** 05: 클라이언트가 계약서를 확정한다(N-15 서명하지 않은 당사자). */
export function confirmContract(db: Db, actorId: string, contractId: string, now: number) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
  requireState(c.status, ["서명 대기"] as const, "계약");
  if (c.clientConfirmedAt) throw new DomainError("BAD_STATE", "이미 확정함");
  if (c.terms.amount === null) throw new DomainError("INVALID", "입력 오류: amount");
  c.clientConfirmedAt = now;
  c.history.push({ at: now, event: "확정" });
  notify(db, unsignedParties(c), "N-15", "contract", c.id, now);
}

/** 05: 클라이언트가 계약서를 고친다. 확정과 기존 서명을 지운다(N-15). */
export function editContract(db: Db, actorId: string, contractId: string, terms: Partial<Contract["terms"]>, now: number) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
  requireState(c.status, ["서명 대기"] as const, "계약");
  const wasConfirmed = c.clientConfirmedAt !== null;
  Object.assign(c.terms, terms);
  c.clientConfirmedAt = null;
  c.clientSignedAt = null;
  c.partnerSignedAt = null;
  c.history.push({ at: now, event: "계약서 고침" });
  if (wasConfirmed) notify(db, [c.partnerId], "N-15", "contract", c.id, now);
}

/** 05: 파트너가 계약서 수정을 요청한다(N-34). */
export function requestContractChange(db: Db, actorId: string, contractId: string, text: string, now: number) {
  const c = getContract(db, contractId);
  if (c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 파트너가 아님");
  requireState(c.status, ["서명 대기"] as const, "계약");
  c.changeRequests.push({ at: now, text });
  c.history.push({ at: now, event: "계약서 수정 요청" });
  notify(db, [c.clientId], "N-34", "contract", c.id, now);
}

/** 05: 서명. 확정 뒤에만. 한쪽 서명은 N-15, 양측 서명이 끝나면 결제 대기(N-14 다른 유효 지원자, N-37 클라이언트). */
export function signContract(db: Db, actorId: string, contractId: string, now: number, requestKey?: string) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    requireParty(c, actorId);
    requireState(c.status, ["서명 대기"] as const, "계약");
    if (!c.clientConfirmedAt) throw new DomainError("BAD_STATE", "확정 전에는 서명할 수 없음");
    if (actorId === c.clientId) { if (c.clientSignedAt) return c.id; c.clientSignedAt = now; }
    else { if (c.partnerSignedAt) return c.id; c.partnerSignedAt = now; }
    c.history.push({ at: now, event: "서명" });
    if (c.clientSignedAt && c.partnerSignedAt) {
      c.status = "결제 대기";
      c.bothSignedAt = now;
      const others = validApplications(db, c.projectId).map((a) => a.partnerId);
      notify(db, others, "N-14", "project", c.projectId, now);
      notify(db, [c.clientId], "N-37", "contract", c.id, now);
    } else {
      notify(db, unsignedParties(c), "N-15", "contract", c.id, now);
    }
    return c.id;
  });
}

/** 계약 취소 공통(05 C-01, C-02, C-03, C-07): 계약 취소, 지원 계약 불성립, 프로젝트 모집 마감. */
function cancelContractCore(db: Db, c: Contract, type: CancelType, now: number, reopen: boolean) {
  c.status = "계약 취소";
  c.cancelType = type;
  c.history.push({ at: now, event: `계약 취소 ${type}` });
  const a = getApplication(db, c.applicationId);
  a.status = "계약 불성립";
  a.updatedAt = now;
  const eventId = { "C-01": "N-16", "C-02": "N-17", "C-03": "N-28", "C-07": "N-36" }[type as "C-01" | "C-02" | "C-03" | "C-07"];
  // 04: N-16은 클라이언트, N-17, N-28, N-36은 계약 당사자
  notify(db, eventId === "N-16" ? [c.clientId] : [c.clientId, c.partnerId], eventId, "contract", c.id, now);
  if (reopen) {
    const p = getProject(db, c.projectId);
    p.status = "모집 마감";
    p.updatedAt = now;
    endIfNoApplicants(db, p, now);
  }
}

/** 05 C-01: 파트너가 계약을 거절한다(서명 대기). */
export function rejectContract(db: Db, actorId: string, contractId: string, now: number) {
  const c = getContract(db, contractId);
  if (c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 파트너가 아님");
  requireState(c.status, ["서명 대기"] as const, "계약");
  cancelContractCore(db, c, "C-01", now, true);
}

/** 05 C-03: 클라이언트가 결제 전에 계약을 취소한다(서명 대기, 결제 대기). 프로젝트는 모집 마감으로. */
export function cancelContractBeforePayment(db: Db, actorId: string, contractId: string, now: number) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
  requireState(c.status, ["서명 대기", "결제 대기"] as const, "계약");
  cancelContractCore(db, c, "C-03", now, true);
}

/** 05: 모의 결제. 성공이면 예치하고 진행 중(N-18), 실패면 결제 대기 유지(N-19). R-05: 같은 요청 키는 한 번만. */
/**
 * 결제 결과를 계약에 반영한다. external이 있으면 외부 결제(토스 승인 결과)를 따르고,
 * 없으면 시험 도구 값 nextPaymentFails로 정한다(브라우저판 모의 결제).
 */
export function payContract(db: Db, actorId: string, contractId: string, now: number, requestKey?: string, external?: "성공" | "실패"): "성공" | "실패" {
  return idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
    requireState(c.status, ["결제 대기"] as const, "계약");
    const amount = c.terms.amount ?? 0;
    const fails = external ? external === "실패" : db.nextPaymentFails;
    if (fails) {
      if (!external) db.nextPaymentFails = false;
      db.payments.push({ id: nextId(db, "pay"), contractId: c.id, amount, result: "실패", at: now });
      notify(db, [c.clientId], "N-19", "contract", c.id, now);
      return "실패";
    }
    db.payments.push({ id: nextId(db, "pay"), contractId: c.id, amount, result: "성공", at: now });
    c.status = "진행 중";
    c.history.push({ at: now, event: "예치" });
    getApplication(db, c.applicationId).status = "계약 성립";
    // 00 7.2: 플랫폼이 다른 지원자의 계약 대금을 예치하면 제출됨 -> 미선정(알림 없음)
    for (const o of validApplications(db, c.projectId)) { o.status = "미선정"; o.updatedAt = now; }
    const p = getProject(db, c.projectId);
    p.status = "진행 중";
    p.updatedAt = now;
    notify(db, [c.clientId, c.partnerId], "N-18", "contract", c.id, now);
    return "성공";
  }) as "성공" | "실패";
}

// ---------- 기한(00 R-08) ----------

const endOfDay = (ymd: string) => kstEndOfDay(ymd);

/** 기한 규칙을 판정한다. Repository의 읽기 진입점과 시각 이동 직후에 부른다. 지난 기한으로 바뀐 상태는 되돌리지 않는다. */
export function applyDeadlines(db: Db, now: number): boolean {
  let changed = false;
  for (const p of db.projects) {
    if (p.status === "모집 중" && p.recruitDeadline && now > endOfDay(p.recruitDeadline)) {
      closeRecruit(db, p.id, now);
      changed = true;
    }
  }
  for (const c of db.contracts) {
    if (c.status === "서명 대기" && now > c.createdAt + TEST_VALUES.signDeadlineMs) {
      cancelContractCore(db, c, "C-02", now, true);
      changed = true;
    } else if (c.status === "결제 대기" && c.bothSignedAt && now > c.bothSignedAt + TEST_VALUES.paymentDeadlineMs) {
      cancelContractCore(db, c, "C-07", now, true);
      changed = true;
    } else if (c.status === "완료 승인 대기") {
      // 05 예외 9행: 확인 기한 전에 N-23, 지나면 자동 완료 승인(N-24, N-25)
      const at = submittedAtOf(c);
      if (at !== undefined && now > at + TEST_VALUES.confirmDeadlineMs) { completeContract(db, c, now, true); changed = true; }
      else if (at !== undefined && !c.autoWarned && now > at + TEST_VALUES.confirmDeadlineMs - TEST_VALUES.confirmWarnMs) {
        c.autoWarned = true;
        notify(db, [c.clientId], "N-23", "contract", c.id, now);
        changed = true;
      }
    }
  }
  // 06: 리뷰 기한이 지나면 한쪽만 제출한 리뷰를 공개한다(N-31). 양쪽 모두 미제출이면 공개할 리뷰가 없다.
  for (const c of db.contracts) {
    const end = c.endedAt;
    if (end == null || now <= end + TEST_VALUES.reviewDeadlineMs) continue;
    const waiting = db.reviews.filter((r) => r.contractId === c.id && r.publishedAt === null);
    if (waiting.length === 0) continue;
    publishReviews(db, waiting, now);
    changed = true;
  }
  return changed;
}

// ---------- 대화방 ----------

/** 직거래 경고 판정(개발 참고 S5 권장안): 전화번호, 계좌번호처럼 보이는 숫자, 이메일 */
export function looksLikeDirectDeal(text: string): boolean {
  return /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/.test(text)
    || /\d{2,6}-\d{2,6}-\d{2,8}/.test(text)
    || /[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
}

export function threadParties(db: Db, thread: string): [string, string] {
  const [kind, id] = thread.split(":");
  if (kind === "contract") { const c = getContract(db, id); return [c.clientId, c.partnerId]; }
  if (kind === "application") { const a = getApplication(db, id); return [getProject(db, a.projectId).clientId, a.partnerId]; }
  throw new DomainError("NOT_FOUND", "대화방 없음");
}

/** 메시지 보내기(N-32 받는 사람). */
export function sendMessage(db: Db, actorId: string, thread: string, body: string, now: number): string {
  const parties = threadParties(db, thread);
  if (!parties.includes(actorId)) throw new DomainError("FORBIDDEN", "대화방 당사자가 아님");
  if (!body.trim()) throw new DomainError("INVALID", "입력 오류: body");
  const id = nextId(db, "m");
  db.messages.push({ id, thread, senderId: actorId, body, createdAt: now, reported: false });
  const [kind, targetId] = thread.split(":");
  notify(db, parties.filter((p) => p !== actorId), "N-32", kind as "contract" | "application", targetId, now);
  return id;
}

/** 메시지 신고(05 예외 11행, 개발 참고 9절): 신고 기록만 남긴다. 자기 메시지는 신고하지 않는다. */
export function reportMessage(db: Db, actorId: string, messageId: string) {
  const m = must(db.messages.find((x) => x.id === messageId), "메시지");
  if (!threadParties(db, m.thread).includes(actorId)) throw new DomainError("FORBIDDEN", "대화방 당사자가 아님");
  if (m.senderId === actorId) throw new DomainError("INVALID", "자기 메시지는 신고할 수 없음");
  m.reported = true;
  m.reportedBy = actorId;
  delete m.handled;
}

/** 대화방 위쪽 "신고"(TX-H19-01): 상대가 보낸 메시지를 모두 신고로 남기고 건수를 돌려준다. 0이면 신고할 메시지가 없다. */
export function reportThread(db: Db, actorId: string, thread: string): number {
  if (!threadParties(db, thread).includes(actorId)) throw new DomainError("FORBIDDEN", "대화방 당사자가 아님");
  const theirs = db.messages.filter((m) => m.thread === thread && m.senderId !== actorId);
  for (const m of theirs) { m.reported = true; m.reportedBy = actorId; delete m.handled; }
  return theirs.length;
}

/**
 * 운영자의 메시지 신고 처리(H-34 "처리 결과 기록", 00 6절 120행). 처리 종류(경고, 가림 등)는 문서에 없어
 * 미확정 표지로 두므로 처리 완료 기록만 남긴다. 메시지와 알림은 바꾸지 않는다(04 이벤트 표에 메시지 신고 결과 알림이 없다).
 */
export function handleMessageReport(db: Db, actorId: string, messageId: string, now: number) {
  requireRole(db, actorId, "operator");
  const m = must(db.messages.find((x) => x.id === messageId), "메시지");
  if (!m.reported) throw new DomainError("BAD_STATE", "신고된 메시지가 아님");
  m.reported = false;
  m.handled = { by: actorId, at: now };
}

/** 신고한 사람의 ID(기록이 없으면 보낸 사람의 상대 당사자) */
export function reporterOf(db: Db, m: Message): string | null {
  if (m.reportedBy) return m.reportedBy;
  try { return threadParties(db, m.thread).find((p) => p !== m.senderId) ?? null; } catch { return null; }
}

/** 알림 읽음(04 단계 4행): 그 사용자의 알림만 바꾼다. 이미 읽은 알림은 시각을 바꾸지 않는다. */
export function markNotificationsRead(db: Db, userId: string, ids: string[], now: number) {
  for (const n of db.notifications) {
    if (n.userId === userId && ids.includes(n.id) && !n.readAt) n.readAt = now;
  }
}

// ---------- 계정(01) ----------

type MailKind = TestMail["kind"];

export const emailOk = (email: string) => /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(email.trim());
/**
 * 비밀번호 규칙. 문서에 규칙이 없어 이번 판 시험용 규칙을 쓴다(확인 항목 B2-2): 8자 이상, 영문과 숫자를 함께 쓴다.
 * 비밀번호는 저장하지 않는다(개발 참고 3절). 화면이 입력 형식만 이 함수로 검사한다.
 */
export const passwordOk = (pw: string) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
const normEmail = (email: string) => email.trim().toLowerCase();
export const accountByEmail = (db: Db, email: string) => db.accounts.find((a) => a.email === normEmail(email)) ?? null;

export function sendMail(db: Db, to: string, kind: MailKind, now: number, next?: string): string {
  const id = nextId(db, "mail");
  db.mails.push({ id, to: normEmail(to), kind, token: id, createdAt: now, expiresAt: now + TEST_VALUES.mailValidMs, ...(next ? { next } : {}) });
  return id;
}

/** 메일 링크를 연다. 만료면 "만료"를 돌려준다(H-14-c, H-30-c). */
export function openMail(db: Db, token: string, now: number): "유효" | "만료" {
  const m = must(db.mails.find((x) => x.token === token), "메일");
  return now >= m.expiresAt ? "만료" : "유효";
}

/** 링크 상태: 없는 링크, 다른 종류의 링크, 만료, 이미 쓴 링크를 나눈다. */
export function mailState(db: Db, token: string, kind: MailKind, now: number): "유효" | "만료" | "사용함" | "없음" {
  const m = db.mails.find((x) => x.token === token && x.kind === kind);
  if (!m) return "없음";
  if (m.usedAt) return "사용함";
  return now >= m.expiresAt ? "만료" : "유효";
}
export const mailOf = (db: Db, token: string) => db.mails.find((x) => x.token === token) ?? null;

/**
 * 같은 주소의 같은 종류 메일을 다시 보낸다. 간격 안이면 보내지 않는다(재발송 간격 제한).
 * 다시 보내면 그 주소의 쓰지 않은 이전 메일은 만료시킨다(링크가 여러 개 살아 있지 않게. 검수 2026-12-02).
 */
export function resendMail(db: Db, to: string, kind: MailKind, now: number, next?: string): "보냄" | "간격" {
  const same = db.mails.filter((m) => m.to === normEmail(to) && m.kind === kind);
  const last = [...same].sort((a, b) => b.createdAt - a.createdAt)[0];
  if (last && now - last.createdAt < TEST_VALUES.resendGapMs) return "간격";
  for (const m of same) if (!m.usedAt && m.expiresAt > now) m.expiresAt = now;
  sendMail(db, to, kind, now, next ?? last?.next);
  return "보냄";
}

/** 01 단계 2행: 이메일 가입. 이메일 형식과 중복을 확인하고 인증 메일을 보낸다. 계정은 남은 단계를 마칠 때 만든다. */
export function startEmailSignup(db: Db, email: string, now: number, next?: string): string {
  if (!emailOk(email)) throw new DomainError("INVALID", "입력 오류: email");
  if (accountByEmail(db, email)) throw new DomainError("DUPLICATE_EMAIL", "이미 가입한 이메일");
  return sendMail(db, email, "인증 메일", now, next);
}

export interface SignupInput {
  /** 인증 메일 링크로 왔을 때 */
  token?: string;
  /** 소셜 인증(테스트)으로 왔을 때의 이메일 */
  socialEmail?: string;
  name: string;
  role: "client" | "partner";
  /** 파트너 분야(역할별 필수 정보, 01 단계 6행) */
  category?: string;
  terms: boolean;
  marketing: boolean;
}

/** 01 단계 3~6행과 8행: 링크 확인, 약관 동의 기록, 역할 저장, 기본 정보. 본인 확인(7행)은 범위 밖(D-07). 계정을 만들고 N-01을 보낸다. */
export function completeSignup(db: Db, input: SignupInput, now: number): string {
  let email: string;
  let social = false;
  if (input.token) {
    const st = mailState(db, input.token, "인증 메일", now);
    if (st !== "유효") throw new DomainError("BAD_STATE", `인증 메일 ${st}`);
    email = mailOf(db, input.token)!.to;
  } else if (input.socialEmail) {
    if (!emailOk(input.socialEmail)) throw new DomainError("INVALID", "입력 오류: email");
    email = normEmail(input.socialEmail);
    social = true;
  } else throw new DomainError("INVALID", "가입 경로 없음");
  if (accountByEmail(db, email)) throw new DomainError("DUPLICATE_EMAIL", "이미 가입한 이메일");
  if (!input.terms) throw new DomainError("INVALID", "입력 오류: terms");
  if (!input.name.trim()) throw new DomainError("INVALID", "입력 오류: name");
  if (input.role === "partner" && !input.category?.trim()) throw new DomainError("INVALID", "입력 오류: category");
  const a: Account = {
    id: nextId(db, "u"), email, name: input.name.trim(), role: input.role,
    emailVerified: true, socialLinked: social,
    profile: { category: input.role === "partner" ? input.category!.trim() : "", skills: [], portfolioNames: [] },
    createdAt: now, consent: { termsAt: now, marketing: input.marketing },
  };
  db.accounts.push(a);
  if (input.token) mailOf(db, input.token)!.usedAt = now;
  notify(db, [a.id], "N-01", "account", a.id, now);
  return a.id;
}

/** 01 비밀번호 찾기 절 단계 2행: 계정이 있을 때만 재설정 메일을 보낸다. 화면은 계정 유무와 상관없이 같은 안내를 보인다. */
export function requestPasswordReset(db: Db, email: string, now: number): "보냄" | "간격" {
  if (!emailOk(email)) throw new DomainError("INVALID", "입력 오류: email");
  if (!accountByEmail(db, email)) return "보냄";
  return resendMail(db, email, "비밀번호 재설정", now);
}

/** 01 비밀번호 찾기 절 단계 3~4행: 링크를 확인하고 쓴 링크로 표시한다. 비밀번호는 저장하지 않는다. */
export function resetPassword(db: Db, token: string, now: number): string {
  const st = mailState(db, token, "비밀번호 재설정", now);
  if (st !== "유효") throw new DomainError("BAD_STATE", `재설정 링크 ${st}`);
  const m = mailOf(db, token)!;
  m.usedAt = now;
  return must(accountByEmail(db, m.to), "계정").id;
}

/** 01 예외 4행: 소셜 계정을 같은 이메일의 기존 계정에 연결한다. */
export function linkSocial(db: Db, email: string) {
  const a = must(accountByEmail(db, email), "계정");
  a.socialLinked = true;
  a.emailVerified = true;
  return a.id;
}

// ---------- 결과물, 완료 승인, 정산(05 단계 9~11행) ----------

/** 마지막 결과물 제출 시각. 확인 기한은 이때부터 센다. */
/** 확인 기한 시각(결과물 제출 또는 분쟁 재개 시각 + 7일, 결정 K9). 제출 기록이 없으면 undefined */
export const confirmDueAt = (c: Contract): number | undefined => {
  const at = submittedAtOf(c);
  return at === undefined ? undefined : at + TEST_VALUES.confirmDeadlineMs;
};

export const submittedAtOf = (c: Contract): number | undefined => {
  const at = c.deliverables?.at(-1)?.at ?? [...c.history].reverse().find((h) => h.event === "결과물 제출")?.at;
  // 분쟁 재개로 돌아온 계약은 재개 시각부터 확인 기한을 다시 센다
  return c.confirmFromAt !== undefined ? Math.max(at ?? 0, c.confirmFromAt) : at;
};

export interface DeliverableInput { note: string; fileNames: string[] }

/** 05 단계 9행: 파트너가 결과물을 제출한다. 진행 중 -> 완료 승인 대기(N-21). 설명 글이 있어야 한다. */
export function submitDeliverable(db: Db, actorId: string, contractId: string, input: DeliverableInput, now: number, requestKey?: string) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 파트너가 아님");
    requireState(c.status, ["진행 중"] as const, "계약");
    if (!input.note.trim()) throw new DomainError("INVALID", "입력 오류: note");
    c.deliverables = [...(c.deliverables ?? []), { at: now, note: input.note.trim(), fileNames: input.fileNames }];
    c.status = "완료 승인 대기";
    c.autoWarned = false;
    c.history.push({ at: now, event: "결과물 제출" });
    notify(db, [c.clientId], "N-21", "contract", c.id, now);
    return c.id;
  });
}

/** 05 단계 10행: 클라이언트가 결과물 수정을 요청한다. 완료 승인 대기 -> 진행 중(N-22). */
export function requestRevision(db: Db, actorId: string, contractId: string, now: number) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
  requireState(c.status, ["완료 승인 대기"] as const, "계약");
  c.status = "진행 중";
  c.revisionCount = (c.revisionCount ?? 0) + 1;
  c.history.push({ at: now, event: "결과물 수정 요청" });
  notify(db, [c.partnerId], "N-22", "contract", c.id, now);
}

/** 계약이 끝난 때 공통(완료와 C-04, C-05, C-06): 끝난 시각 기록, 프로젝트 상태, 리뷰 작성 요청(N-29). */
function endContract(db: Db, c: Contract, now: number) {
  c.endedAt = now;
  const p = getProject(db, c.projectId);
  p.updatedAt = now;
  notify(db, [c.clientId, c.partnerId], "N-29", "contract", c.id, now);
  return p;
}

/** 정산 기록을 남긴다. 수수료는 시험용 값(0%)이다. ratio는 부분 정산 때 파트너 몫의 퍼센트다. */
function settle(db: Db, c: Contract, kind: "완료" | "C-04" | "C-05", now: number, ratio = 100) {
  const amount = c.terms.amount ?? 0;
  const gross = Math.round((amount * ratio) / 100);
  const fee = Math.round(gross * TEST_VALUES.feeRate);
  db.settlements.push({ id: nextId(db, "s"), contractId: c.id, partnerId: c.partnerId, amount, fee, payout: gross - fee, kind, at: now });
}

/** 완료 승인(직접 또는 확인 기한 경과). 완료 승인 대기 -> 완료, 프로젝트 완료, 정산(N-24, N-25, N-29). */
function completeContract(db: Db, c: Contract, now: number, auto: boolean) {
  c.status = "완료";
  c.autoApproved = auto;
  c.history.push({ at: now, event: "완료 승인" });
  endContract(db, c, now).status = "완료";
  settle(db, c, "완료", now);
  notify(db, [c.clientId, c.partnerId], "N-24", "contract", c.id, now);
  notify(db, [c.partnerId], "N-25", "contract", c.id, now);
}

/** 05 단계 10행: 클라이언트가 완료 승인을 한다. 같은 요청 두 번은 한 번만 처리한다(R-05). */
export function approveCompletion(db: Db, actorId: string, contractId: string, now: number, requestKey?: string) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "그 계약의 클라이언트가 아님");
    requireState(c.status, ["완료 승인 대기"] as const, "계약");
    completeContract(db, c, now, false);
    return c.id;
  });
}

// ---------- 분쟁과 합의 취소(05 단계 8행, 예외, 상태 전이) ----------

/** 당사자가 분쟁을 접수한다. 진행 중, 완료 승인 대기 -> 분쟁(N-26). 예치금 지급을 멈춘다. */
export function fileDispute(db: Db, actorId: string, contractId: string, now: number, requestKey?: string) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    requireParty(c, actorId);
    requireState(c.status, ["진행 중", "완료 승인 대기"] as const, "계약");
    c.dispute = { by: actorId, at: now, from: c.status as "진행 중" | "완료 승인 대기" };
    c.status = "분쟁";
    c.history.push({ at: now, event: "분쟁 접수" });
    notify(db, [c.clientId, c.partnerId], "N-26", "contract", c.id, now);
    return c.id;
  });
}

export type DisputeResult = { kind: "재개" } | { kind: "부분 정산"; ratio: number } | { kind: "전액 환불" };

/**
 * 운영자의 분쟁 조정(묶음 6 운영자 화면이 부른다). 재개는 진행 중(N-27), 부분 정산(C-05)과 전액 환불(C-06)은 계약 취소(N-27, N-28),
 * 프로젝트는 프로젝트 취소(00 7.1)다. 부분 정산의 비율은 운영자가 정하며 값은 문서에 없다(분쟁 조정 기준은 기획에서 확정할 것).
 */
export function resolveDispute(db: Db, actorId: string, contractId: string, result: DisputeResult, now: number) {
  requireRole(db, actorId, "operator");
  const c = getContract(db, contractId);
  requireState(c.status, ["분쟁"] as const, "계약");
  if (result.kind === "부분 정산" && !(Number.isInteger(result.ratio) && result.ratio >= 1 && result.ratio <= 99)) throw new DomainError("INVALID", "입력 오류: ratio");
  const d = c.dispute ?? { by: c.clientId, at: now, from: "진행 중" as const };
  c.dispute = { ...d, result: { kind: result.kind, at: now, ...(result.kind === "부분 정산" ? { ratio: result.ratio } : {}) } };
  if (result.kind === "재개") {
    // 접수 때 상태로 돌아간다. 완료 승인 대기로 돌아가면 확인 기한과 예고(N-23)를 재개 시각부터 다시 센다.
    c.status = d.from;
    if (d.from === "완료 승인 대기") { c.confirmFromAt = now; c.autoWarned = false; }
    c.mutualCancel = null;
    c.history.push({ at: now, event: "분쟁 재개" });
    notify(db, [c.clientId, c.partnerId], "N-27", "contract", c.id, now);
    return;
  }
  const type: CancelType = result.kind === "부분 정산" ? "C-05" : "C-06";
  c.status = "계약 취소";
  c.cancelType = type;
  c.mutualCancel = null;
  c.history.push({ at: now, event: `계약 취소 ${type}` });
  endContract(db, c, now).status = "프로젝트 취소";
  if (result.kind === "부분 정산") settle(db, c, "C-05", now, result.ratio);
  notify(db, [c.clientId, c.partnerId], "N-27", "contract", c.id, now);
  notify(db, [c.clientId, c.partnerId], "N-28", "contract", c.id, now);
}

/** 한쪽 당사자가 합의 취소(C-04)를 요청한다. ratio는 파트너 몫 비율(0~100 정수, 05 정본 "합의한 비율로 정산과 환불"). 상대 당사자에게 요청을 알린다(N-38, 2026-12-02 사용자 결정 K8, 04 표). */
export function requestMutualCancel(db: Db, actorId: string, contractId: string, ratio: number, now: number) {
  if (!(Number.isInteger(ratio) && ratio >= 0 && ratio <= 100)) throw new DomainError("INVALID", "입력 오류: ratio");
  const c = getContract(db, contractId);
  requireParty(c, actorId);
  requireState(c.status, ["진행 중", "완료 승인 대기", "분쟁"] as const, "계약");
  if (c.mutualCancel) {
    if (c.mutualCancel.by === actorId) return;
    throw new DomainError("BAD_STATE", "상대의 합의 취소 요청이 있음");
  }
  c.mutualCancel = { by: actorId, at: now, ratio };
  c.history.push({ at: now, event: "합의 취소 요청" });
  notify(db, [actorId === c.clientId ? c.partnerId : c.clientId], "N-38", "contract", c.id, now);
}

/** 요청받은 쪽이 답한다. 동의하면 계약 취소(C-04, N-28), 거절하면 요청만 지운다. 동의하면 요청한 비율로 정산 기록을 남긴다(0이면 없음). */
export function respondMutualCancel(db: Db, actorId: string, contractId: string, accept: boolean, now: number) {
  const c = getContract(db, contractId);
  requireParty(c, actorId);
  requireState(c.status, ["진행 중", "완료 승인 대기", "분쟁"] as const, "계약");
  if (!c.mutualCancel) throw new DomainError("BAD_STATE", "합의 취소 요청 없음");
  if (c.mutualCancel.by === actorId) throw new DomainError("FORBIDDEN", "요청한 사람은 답할 수 없음");
  const ratio = c.mutualCancel.ratio;
  c.mutualCancel = null;
  if (!accept) { c.history.push({ at: now, event: "합의 취소 거절" }); return; }
  if (c.dispute && !c.dispute.result) c.dispute.result = { kind: "합의 취소", at: now };
  c.status = "계약 취소";
  c.cancelType = "C-04";
  c.history.push({ at: now, event: "계약 취소 C-04" });
  endContract(db, c, now).status = "프로젝트 취소";
  // 합의한 비율만큼 파트너에게 정산한다. 0이면 전액 환불이라 정산 기록이 없다. ratio가 없는 옛 요청은 정산 없이 취소한다.
  if (ratio !== undefined && ratio > 0) settle(db, c, "C-04", now, ratio);
  notify(db, [c.clientId, c.partnerId], "N-28", "contract", c.id, now);
}

// ---------- 리뷰(06) ----------

export const REVIEW_ITEMS = 4;
const REVIEWABLE_CANCEL: CancelType[] = ["C-04", "C-05", "C-06"];

/** 리뷰 자격(06 리뷰 자격 표): 완료와 C-04, C-05, C-06 취소만 허용. 분쟁은 끝날 때까지, 그 밖의 취소는 불허. */
export const reviewable = (c: Contract) => c.status === "완료" || (c.status === "계약 취소" && c.cancelType !== null && REVIEWABLE_CANCEL.includes(c.cancelType));

export const reviewDueAt = (c: Contract) => (c.endedAt == null ? null : c.endedAt + TEST_VALUES.reviewDeadlineMs);

/** 내가 쓴 리뷰와 상대가 쓴 리뷰 */
export const myReviewOf = (db: Db, contractId: string, userId: string) => db.reviews.find((r) => r.contractId === contractId && r.authorId === userId) ?? null;

export type ReviewState =
  | { kind: "write" }
  | { kind: "waiting" }
  /** copy는 사유 문구 ID. 진행 중처럼 사유 문구가 없으면 null(TX-H23-17만 보인다) */
  | { kind: "blocked"; copy: "TX-H23-18" | "TX-H23-19" | "TX-H23-20" | null };

/** 리뷰 작성 화면(H-23)이 보일 모습을 정한다(06 단계 1행: 리뷰 자격과 리뷰 기한 확인). */
export function reviewState(db: Db, c: Contract, userId: string, now: number): ReviewState {
  if (myReviewOf(db, c.id, userId)) return { kind: "waiting" };
  if (c.status === "분쟁") return { kind: "blocked", copy: "TX-H23-19" };
  if (c.status === "계약 취소" && !reviewable(c)) return { kind: "blocked", copy: "TX-H23-20" };
  if (!reviewable(c)) return { kind: "blocked", copy: null };
  const due = reviewDueAt(c);
  if (due !== null && now > due) return { kind: "blocked", copy: "TX-H23-18" };
  return { kind: "write" };
}

/** "리뷰 쓰기"를 보일 계약(H-24, 06 진입점과 예외 3행): 자격이 있고 기한 안이며 내가 아직 안 쓴 계약 중 기한이 가장 가까운 것 */
export function reviewableContract(db: Db, userId: string, now: number): Contract | null {
  return db.contracts
    .filter((c) => (c.clientId === userId || c.partnerId === userId) && reviewState(db, c, userId, now).kind === "write")
    .sort((a, b) => (reviewDueAt(a) ?? 0) - (reviewDueAt(b) ?? 0))[0] ?? null;
}

export interface ReviewInput { stars: number; items: number[]; text: string }

const star = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;

/** 06 흐름도: 리뷰 제출. 상대가 이미 냈으면 양쪽 동시 공개(N-31), 아니면 상대에게 독촉(N-30). 필수: 전체 별점과 항목 4개(후기는 선택, 확인 항목 B5-13). */
export function submitReview(db: Db, actorId: string, contractId: string, input: ReviewInput, now: number, requestKey?: string) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    requireParty(c, actorId);
    const st = reviewState(db, c, actorId, now);
    if (st.kind !== "write") throw new DomainError("BAD_STATE", "리뷰를 쓸 수 없음");
    if (!star(input.stars) || input.items.length !== REVIEW_ITEMS || !input.items.every(star)) throw new DomainError("INVALID", "입력 오류: stars");
    const other = c.clientId === actorId ? c.partnerId : c.clientId;
    const r: Review = { id: nextId(db, "r"), contractId, authorId: actorId, targetId: other, stars: input.stars, items: input.items, text: input.text.trim(), createdAt: now, publishedAt: null, reported: false, hidden: false };
    db.reviews.push(r);
    const theirs = myReviewOf(db, contractId, other);
    if (theirs) publishReviews(db, [r, theirs], now);
    else notify(db, [other], "N-30", "contract", contractId, now);
    return r.id;
  });
}

/** 리뷰를 공개하고 리뷰 대상에게 알린다(N-31). */
function publishReviews(db: Db, list: Review[], now: number) {
  for (const r of list) {
    r.publishedAt = now;
    notify(db, [r.targetId], "N-31", "contract", r.contractId, now);
  }
}

/** 06 단계 6행: 답글은 리뷰 대상이 공개된 리뷰에 한 번만 쓴다. */
export function replyToReview(db: Db, actorId: string, reviewId: string, text: string, now: number) {
  const r = must(db.reviews.find((x) => x.id === reviewId), "리뷰");
  if (r.targetId !== actorId) throw new DomainError("FORBIDDEN", "리뷰 대상이 아님");
  if (r.publishedAt === null || r.hidden) throw new DomainError("BAD_STATE", "공개된 리뷰가 아님");
  if (r.reply) throw new DomainError("BAD_STATE", "이미 답글을 씀");
  if (!text.trim()) throw new DomainError("INVALID", "입력 오류: text");
  r.reply = { text: text.trim(), at: now };
}

/** 06 단계 6행: 리뷰 대상이 신고하면 운영자 검토로 보낸다(운영자 화면은 묶음 6). */
export function reportReview(db: Db, actorId: string, reviewId: string) {
  const r = must(db.reviews.find((x) => x.id === reviewId), "리뷰");
  if (r.targetId !== actorId) throw new DomainError("FORBIDDEN", "리뷰 대상이 아님");
  if (r.publishedAt === null || r.hidden) throw new DomainError("BAD_STATE", "공개된 리뷰가 아님");
  r.reported = true;
}

/** 06 흐름도 RPT: 운영자 검토. 위반이면 가리고(HIDE), 위반이 아니면 유지한다. */
export function moderateReview(db: Db, actorId: string, reviewId: string, decision: "위반" | "위반 아님") {
  requireRole(db, actorId, "operator");
  const r = must(db.reviews.find((x) => x.id === reviewId), "리뷰");
  if (!r.reported) throw new DomainError("BAD_STATE", "신고된 리뷰가 아님");
  r.reported = false;
  if (decision === "위반") r.hidden = true;
}

/** 받은 리뷰 평점: 공개되고 가려지지 않은 리뷰의 전체 별점 평균(06 "평점 계산 방식은 기획에서 확정할 것"이라 단순 평균) */
export function ratingOf(db: Db, userId: string): { avg: number; count: number } | null {
  const list = db.reviews.filter((r) => r.targetId === userId && r.publishedAt !== null && !r.hidden);
  if (list.length === 0) return null;
  return { avg: list.reduce((a, r) => a + r.stars, 0) / list.length, count: list.length };
}

// ---------- 알림 설정(04 단계 5행) ----------

/** 일반 알림과 마케팅 알림을 켜고 끈다. 필수 알림은 끌 수 없다. */
export function setNotifPref(db: Db, userId: string, kind: "general" | "marketing", on: boolean) {
  const a = getAccount(db, userId);
  a.notifPrefs = { ...prefsOf(a), [kind]: on };
}
