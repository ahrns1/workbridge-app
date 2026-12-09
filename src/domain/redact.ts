// 읽기 거르기(설계 09 문서 4절). 서버가 read와 exec 응답을 보내기 전에 보는 사람에 맞게 Db를 거른다.
// 원칙: 보는 사람이 당사자가 아닌 기록은 보내지 않는다. 남의 계정은 이름, 역할, 공개 프로필만 보낸다(메일 제외).
// 운영자는 전부 본다. 요청 키(requestKeys)에는 남의 명령 결과가 있어 운영자 말고는 보내지 않는다.
// 메일함(mails)은 브라우저판 가입 시험용이다. 서버판(server)은 가입을 막으므로 운영자 말고는 보내지 않는다.

import type { Account, Db, Project } from "./types";

/** 로그인하지 않은 사람도 볼 수 있는 프로젝트 상태(모집 중 이후) */
const PUBLIC_STATUSES: ReadonlySet<Project["status"]> = new Set(["모집 중", "모집 마감", "무지원 종료", "계약 중", "진행 중", "완료"]);

/** 남에게 보여 주는 계정 모양: 메일, 동의, 알림 설정을 뺀다 */
function publicAccount(a: Account): Account {
  return {
    id: a.id,
    email: "",
    name: a.name,
    role: a.role,
    emailVerified: false,
    socialLinked: false,
    profile: a.profile,
    createdAt: a.createdAt,
  };
}

/** 대화방 열쇠의 당사자인지(contract:<id>는 계약 당사자, application:<id>는 지원자와 그 프로젝트의 클라이언트) */
function isThreadParty(db: Db, thread: string, viewerId: string): boolean {
  const [kind, id] = thread.split(":");
  if (kind === "contract") {
    const c = db.contracts.find((x) => x.id === id);
    return !!c && (c.clientId === viewerId || c.partnerId === viewerId);
  }
  if (kind === "application") {
    const a = db.applications.find((x) => x.id === id);
    if (!a) return false;
    if (a.partnerId === viewerId) return true;
    return db.projects.find((p) => p.id === a.projectId)?.clientId === viewerId;
  }
  return false;
}

export interface RedactOptions {
  /** 시험 도구가 켜져 있으면 메일함을 보낸다(브라우저판 가입 흐름 시험용 모의 메일함) */
  testTools?: boolean;
  /** 서버판이면 true. 운영자가 아니면 메일함을 보내지 않는다 */
  server?: boolean;
}

/**
 * viewerId가 볼 수 있는 기록만 남긴 새 Db를 돌려준다. 원본 db는 바꾸지 않는다.
 * viewerId가 null이면 로그인하지 않은 사람이다.
 */
export function redact(db: Db, viewerId: string | null, opt: RedactOptions = {}): Db {
  const viewer = viewerId ? db.accounts.find((a) => a.id === viewerId) ?? null : null;
  if (viewer?.role === "operator") return structuredClone(db);

  const me = viewer?.id ?? null;
  const showMails = !!opt.testTools && !opt.server;

  // 내가 당사자인 계약
  const contracts = me ? db.contracts.filter((c) => c.clientId === me || c.partnerId === me) : [];
  const contractIds = new Set(contracts.map((c) => c.id));

  // 프로젝트: 공개 상태 + 내 프로젝트 + 내가 지원했거나 계약한 프로젝트
  const myAppProjectIds = new Set(me ? db.applications.filter((a) => a.partnerId === me).map((a) => a.projectId) : []);
  const myContractProjectIds = new Set(contracts.map((c) => c.projectId));
  const projects = db.projects.filter((p) =>
    PUBLIC_STATUSES.has(p.status) || p.clientId === me || myAppProjectIds.has(p.id) || myContractProjectIds.has(p.id));
  const myProjectIds = new Set(me ? db.projects.filter((p) => p.clientId === me).map((p) => p.id) : []);

  // 지원서: 내 지원서 + 내 프로젝트에 들어온 지원서(임시 저장은 쓴 사람만)
  const applications = me
    ? db.applications.filter((a) => a.partnerId === me || (myProjectIds.has(a.projectId) && a.status !== "임시 저장"))
    : [];

  // 리뷰: 공개됐고 가려지지 않은 리뷰 + 내가 쓴 리뷰 + 공개된 나에 대한 리뷰(가려진 것 포함)
  const reviews = db.reviews.filter((r) =>
    (r.publishedAt != null && !r.hidden) || (me != null && (r.authorId === me || (r.targetId === me && r.publishedAt != null))));

  // 계정: 나는 전부, 남은 공개 모양. 로그인 전에는 공개 프로젝트의 클라이언트와 공개 리뷰의 당사자만
  const visibleIds = new Set<string>();
  if (me) db.accounts.forEach((a) => visibleIds.add(a.id));
  else {
    projects.forEach((p) => visibleIds.add(p.clientId));
    reviews.forEach((r) => { visibleIds.add(r.authorId); visibleIds.add(r.targetId); });
  }
  const accounts = db.accounts.filter((a) => visibleIds.has(a.id)).map((a) => (a.id === me ? structuredClone(a) : publicAccount(a)));

  return structuredClone({
    schemaVersion: db.schemaVersion,
    seq: db.seq,
    accounts,
    projects,
    applications,
    contracts,
    payments: db.payments.filter((p) => contractIds.has(p.contractId)),
    settlements: db.settlements.filter((s) => contractIds.has(s.contractId)),
    reviews,
    notifications: me ? db.notifications.filter((n) => n.userId === me) : [],
    messages: me ? db.messages.filter((m) => isThreadParty(db, m.thread, me)) : [],
    favorites: me ? db.favorites.filter((f) => f.partnerId === me) : [],
    mails: showMails ? db.mails : [],
    requestKeys: {},
    nextPaymentFails: db.nextPaymentFails,
  });
}
