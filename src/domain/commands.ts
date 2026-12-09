// 명령 목록(설계 09 문서 3절). 화면은 함수(클로저) 대신 명령 이름과 인자를 보낸다.
// 브라우저판(repository의 local 저장소)과 서버판(Edge Function "api")이 이 파일을 같이 쓴다.
// 실행자 ID는 브라우저가 정하지 않는다. 서버는 로그인 토큰으로 찾은 계정 ID를 넘긴다.

import * as E from "./engine";
import { DomainError, type Db } from "./types";
import { buildSeed, TEST_ACCOUNTS, type SeedSet } from "@/data/seed";
import { createFresh, JUMPS } from "@/testkit/jumps";

export interface CommandContext {
  now: number;
  /** 한국 날짜 YYYY-MM-DD(테스트 도구 시각 반영) */
  today: string;
  /** 서버판이면 true. 가입 명령을 거부하고 서버 전용 명령을 막는다(설계 15절 D10) */
  server: boolean;
  /** 시험 도구 허용(서버판은 TEST_TOOLS=on일 때만, 설계 13절 노랑 3) */
  testTools: boolean;
  /**
   * 서버 내부 호출(토스 승인 확인 뒤 api 함수가 직접 부름)이면 true.
   * 브라우저가 보낸 exec 요청에는 절대 true를 넣지 않는다. 서버 전용 명령(payContract)은 이 값이 있어야 실행된다.
   */
  internal?: boolean;
}

/** 서버판에서 브라우저 요청으로는 부를 수 없는 명령 */
export const SERVER_INTERNAL: ReadonlySet<string> = new Set(["payContract"]);

/** 명령 하나. db를 바꾸고 결과를 돌려준다. 오류는 DomainError로 던진다. */
type Command<A, R> = (db: Db, actorId: string | null, args: A, ctx: CommandContext) => R;

const who = (actorId: string | null): string => {
  if (!actorId) throw new DomainError("FORBIDDEN", "로그인 필요");
  return actorId;
};

const browserOnly = (ctx: CommandContext) => {
  if (ctx.server) throw new DomainError("FORBIDDEN", "서버판에서는 가입 기능을 쓰지 않는다(시험 계정 사용)");
};

const testOnly = (db: Db, actorId: string | null, ctx: CommandContext) => {
  if (!ctx.testTools) throw new DomainError("FORBIDDEN", "시험 도구가 꺼져 있음");
  // 서버판은 운영자만 시험 도구를 쓴다(설계 13절 노랑 3). 브라우저판은 지금처럼 누구나 쓴다.
  if (ctx.server) {
    const a = db.accounts.find((x) => x.id === actorId);
    if (!a || a.role !== "operator") throw new DomainError("FORBIDDEN", "시험 도구는 운영자만");
  }
};

/** 예시 데이터로 db 전체를 바꾼다(db 객체는 그대로 두고 내용만 바꾼다). */
function replaceDb(db: Db, next: Db) {
  for (const k of Object.keys(db) as (keyof Db)[]) delete db[k];
  Object.assign(db, next);
}

export const COMMANDS = {
  // ---------- 프로젝트 ----------
  saveProjectDraft: ((db, a, x: { input: Partial<E.ProjectInput>; projectId?: string }, c) =>
    E.saveProjectDraft(db, who(a), x.input, c.now, x.projectId)) as Command<{ input: Partial<E.ProjectInput>; projectId?: string }, string>,
  submitProject: ((db, a, x: { projectId: string }, c) =>
    E.submitProject(db, who(a), x.projectId, c.now, c.today)) as Command<{ projectId: string }, void>,
  /** 초안 저장과 제출을 한 번에(projects/new 등록 버튼) */
  saveAndSubmitProject: ((db, a, x: { input: E.ProjectInput; projectId?: string }, c) => {
    const id = E.saveProjectDraft(db, who(a), x.input, c.now, x.projectId);
    E.submitProject(db, who(a), id, c.now, c.today);
    return id;
  }) as Command<{ input: E.ProjectInput; projectId?: string }, string>,
  deleteProjectDraft: ((db, a, x: { projectId: string }) =>
    E.deleteProjectDraft(db, who(a), x.projectId)) as Command<{ projectId: string }, void>,
  editOpenProject: ((db, a, x: { projectId: string; input: E.ProjectInput }, c) =>
    E.editOpenProject(db, who(a), x.projectId, x.input, c.now)) as Command<{ projectId: string; input: E.ProjectInput }, void>,
  closeRecruit: ((db, a, x: { projectId: string }, c) =>
    E.closeRecruit(db, x.projectId, c.now, who(a))) as Command<{ projectId: string }, void>,
  cancelProject: ((db, a, x: { projectId: string }, c) =>
    E.cancelProject(db, who(a), x.projectId, c.now)) as Command<{ projectId: string }, void>,
  toggleFavorite: ((db, a, x: { projectId: string }) =>
    E.toggleFavorite(db, who(a), x.projectId)) as Command<{ projectId: string }, boolean>,
  setFavorite: ((db, a, x: { projectId: string; on: boolean }) =>
    E.setFavorite(db, who(a), x.projectId, x.on)) as Command<{ projectId: string; on: boolean }, void>,

  // ---------- 지원 ----------
  saveApplicationDraft: ((db, a, x: { projectId: string; input: Partial<E.ApplicationInput> }, c) =>
    E.saveApplicationDraft(db, who(a), x.projectId, x.input, c.now)) as Command<{ projectId: string; input: Partial<E.ApplicationInput> }, string>,
  submitApplication: ((db, a, x: { projectId: string; input: Partial<E.ApplicationInput>; requestKey?: string }, c) =>
    E.submitApplication(db, who(a), x.projectId, x.input, c.now, x.requestKey)) as Command<{ projectId: string; input: Partial<E.ApplicationInput>; requestKey?: string }, string>,
  withdrawApplication: ((db, a, x: { applicationId: string }, c) =>
    E.withdrawApplication(db, who(a), x.applicationId, c.now)) as Command<{ applicationId: string }, void>,
  requestMeeting: ((db, a, x: { applicationId: string }, c) =>
    E.requestMeeting(db, who(a), x.applicationId, c.now)) as Command<{ applicationId: string }, void>,
  selectApplicant: ((db, a, x: { applicationId: string }, c) =>
    E.selectApplicant(db, who(a), x.applicationId, c.now)) as Command<{ applicationId: string }, string>,

  // ---------- 계약 ----------
  confirmContract: ((db, a, x: { contractId: string }, c) =>
    E.confirmContract(db, who(a), x.contractId, c.now)) as Command<{ contractId: string }, void>,
  editContract: ((db, a, x: { contractId: string; terms: Partial<Db["contracts"][number]["terms"]> }, c) =>
    E.editContract(db, who(a), x.contractId, x.terms, c.now)) as Command<{ contractId: string; terms: Partial<Db["contracts"][number]["terms"]> }, void>,
  requestContractChange: ((db, a, x: { contractId: string; text: string }, c) =>
    E.requestContractChange(db, who(a), x.contractId, x.text, c.now)) as Command<{ contractId: string; text: string }, void>,
  signContract: ((db, a, x: { contractId: string; requestKey?: string }, c) =>
    E.signContract(db, who(a), x.contractId, c.now, x.requestKey)) as Command<{ contractId: string; requestKey?: string }, void>,
  rejectContract: ((db, a, x: { contractId: string }, c) =>
    E.rejectContract(db, who(a), x.contractId, c.now)) as Command<{ contractId: string }, void>,
  cancelContractBeforePayment: ((db, a, x: { contractId: string }, c) =>
    E.cancelContractBeforePayment(db, who(a), x.contractId, c.now)) as Command<{ contractId: string }, void>,
  /** 결제 반영. 브라우저판은 모의 결제로 쓴다. 서버판은 화면에서 부를 수 없고 결제 승인 뒤 서버만 부른다(설계 7절) */
  payContract: ((db, a, x: { contractId: string; requestKey?: string; result?: "성공" | "실패" }, c) => {
    // 서버판: 결과는 서버가 토스 승인 API로 확인한 값만 받는다. 브라우저가 보낸 result는 믿지 않는다.
    if (c.server && (!c.internal || x.result === undefined)) throw new DomainError("FORBIDDEN", "서버판 결제는 결제 승인으로만");
    return E.payContract(db, who(a), x.contractId, c.now, x.requestKey, c.server ? x.result : undefined);
  }) as Command<{ contractId: string; requestKey?: string; result?: "성공" | "실패" }, "성공" | "실패">,

  // ---------- 진행 ----------
  submitDeliverable: ((db, a, x: { contractId: string; input: E.DeliverableInput; requestKey?: string }, c) =>
    E.submitDeliverable(db, who(a), x.contractId, x.input, c.now, x.requestKey)) as Command<{ contractId: string; input: E.DeliverableInput; requestKey?: string }, void>,
  requestRevision: ((db, a, x: { contractId: string }, c) =>
    E.requestRevision(db, who(a), x.contractId, c.now)) as Command<{ contractId: string }, void>,
  approveCompletion: ((db, a, x: { contractId: string; requestKey?: string }, c) =>
    E.approveCompletion(db, who(a), x.contractId, c.now, x.requestKey)) as Command<{ contractId: string; requestKey?: string }, void>,
  fileDispute: ((db, a, x: { contractId: string; requestKey?: string }, c) =>
    E.fileDispute(db, who(a), x.contractId, c.now, x.requestKey)) as Command<{ contractId: string; requestKey?: string }, void>,
  requestMutualCancel: ((db, a, x: { contractId: string; ratio: number }, c) =>
    E.requestMutualCancel(db, who(a), x.contractId, x.ratio, c.now)) as Command<{ contractId: string; ratio: number }, void>,
  respondMutualCancel: ((db, a, x: { contractId: string; accept: boolean }, c) =>
    E.respondMutualCancel(db, who(a), x.contractId, x.accept, c.now)) as Command<{ contractId: string; accept: boolean }, void>,

  // ---------- 후기 ----------
  submitReview: ((db, a, x: { contractId: string; input: E.ReviewInput; requestKey?: string }, c) =>
    E.submitReview(db, who(a), x.contractId, x.input, c.now, x.requestKey)) as Command<{ contractId: string; input: E.ReviewInput; requestKey?: string }, void>,
  replyToReview: ((db, a, x: { reviewId: string; text: string }, c) =>
    E.replyToReview(db, who(a), x.reviewId, x.text, c.now)) as Command<{ reviewId: string; text: string }, void>,
  reportReview: ((db, a, x: { reviewId: string }) =>
    E.reportReview(db, who(a), x.reviewId)) as Command<{ reviewId: string }, void>,

  // ---------- 대화 ----------
  sendMessage: ((db, a, x: { thread: string; body: string }, c) =>
    E.sendMessage(db, who(a), x.thread, x.body, c.now)) as Command<{ thread: string; body: string }, string>,
  reportMessage: ((db, a, x: { messageId: string }) =>
    E.reportMessage(db, who(a), x.messageId)) as Command<{ messageId: string }, void>,
  reportThread: ((db, a, x: { thread: string }) =>
    E.reportThread(db, who(a), x.thread)) as Command<{ thread: string }, number>,

  // ---------- 알림(실행자 본인만) ----------
  markNotificationsRead: ((db, a, x: { ids: string[] }, c) =>
    E.markNotificationsRead(db, who(a), x.ids, c.now)) as Command<{ ids: string[] }, void>,
  setNotifPref: ((db, a, x: { kind: "general" | "marketing"; on: boolean }) =>
    E.setNotifPref(db, who(a), x.kind, x.on)) as Command<{ kind: "general" | "marketing"; on: boolean }, void>,

  // ---------- 운영자(engine이 역할을 검사한다) ----------
  reviewProject: ((db, a, x: { projectId: string; decision: "통과" | "보완 요청" | "반려"; note: string }, c) =>
    E.reviewProject(db, who(a), x.projectId, x.decision, x.note, c.now)) as Command<{ projectId: string; decision: "통과" | "보완 요청" | "반려"; note: string }, void>,
  resolveDispute: ((db, a, x: { contractId: string; result: E.DisputeResult }, c) =>
    E.resolveDispute(db, who(a), x.contractId, x.result, c.now)) as Command<{ contractId: string; result: E.DisputeResult }, void>,
  handleMessageReport: ((db, a, x: { messageId: string }, c) =>
    E.handleMessageReport(db, who(a), x.messageId, c.now)) as Command<{ messageId: string }, void>,
  moderateReview: ((db, a, x: { reviewId: string; decision: "위반" | "위반 아님" }) =>
    E.moderateReview(db, who(a), x.reviewId, x.decision)) as Command<{ reviewId: string; decision: "위반" | "위반 아님" }, void>,

  // ---------- 가입(브라우저판만, 설계 15절 D10) ----------
  startEmailSignup: ((db, _a, x: { email: string; next?: string }, c) => { browserOnly(c); return E.startEmailSignup(db, x.email, c.now, x.next); }) as Command<{ email: string; next?: string }, string>,
  resendMail: ((db, _a, x: { to: string; kind: Parameters<typeof E.resendMail>[2]; next?: string }, c) => { browserOnly(c); return E.resendMail(db, x.to, x.kind, c.now, x.next); }) as Command<{ to: string; kind: Parameters<typeof E.resendMail>[2]; next?: string }, "보냄" | "간격">,
  completeSignup: ((db, _a, x: { input: E.SignupInput }, c) => { browserOnly(c); return E.completeSignup(db, x.input, c.now); }) as Command<{ input: E.SignupInput }, string>,
  requestPasswordReset: ((db, _a, x: { email: string }, c) => { browserOnly(c); return E.requestPasswordReset(db, x.email, c.now); }) as Command<{ email: string }, "보냄" | "간격">,
  resetPassword: ((db, _a, x: { token: string }, c) => { browserOnly(c); return E.resetPassword(db, x.token, c.now); }) as Command<{ token: string }, string>,
  linkSocial: ((db, _a, x: { email: string }, c) => { browserOnly(c); return E.linkSocial(db, x.email); }) as Command<{ email: string }, void>,

  // ---------- 시험 도구(설계 3절 D4). 시각 이동은 db 밖(repository, app_state.clock_offset)에서 한다 ----------
  resetData: ((db, a, x: { set?: SeedSet }, c) => { testOnly(db, a, c); replaceDb(db, buildSeed(c.now, x.set ?? "기본")); }) as Command<{ set?: SeedSet }, void>,
  setNextPaymentFails: ((db, a, x: { on: boolean }, c) => { testOnly(db, a, c); db.nextPaymentFails = x.on; }) as Command<{ on: boolean }, void>,
  /** 시험 도구의 운영자 검토 버튼(운영자 계정으로 실행) */
  testReviewProject: ((db, a, x: { projectId: string; decision: "통과" | "보완 요청" | "반려"; note: string }, c) => {
    testOnly(db, a, c);
    const op = db.accounts.find((y) => y.role === "operator");
    if (!op) throw new DomainError("NOT_FOUND", "운영자 계정 없음");
    E.reviewProject(db, op.id, x.projectId, x.decision, x.note, c.now);
  }) as Command<{ projectId: string; decision: "통과" | "보완 요청" | "반려"; note: string }, void>,
  /** 상태 바로가기. 예시 데이터를 다시 채우고 준비 기록을 더한다. 로그인할 계정 ID를 돌려준다(null이면 로그아웃) */
  jump: ((db, a, x: { id: string }, c) => {
    testOnly(db, a, c);
    const j = JUMPS.find((y) => y.id === x.id);
    if (!j) throw new DomainError("NOT_FOUND", "상태 바로가기 없음");
    replaceDb(db, buildSeed(c.now, j.seed ?? "기본"));
    j.prepare?.(db, c.now);
    if (j.fresh) {
      const uid = createFresh(db, j.fresh, c.now);
      if (j.noNotifications) db.notifications = db.notifications.filter((n) => n.userId !== uid);
      return uid;
    }
    return j.account ? TEST_ACCOUNTS[j.account].id : null;
  }) as Command<{ id: string }, string | null>,
} as const;

export type CommandName = keyof typeof COMMANDS;
export type ArgsOf<N extends CommandName> = Parameters<(typeof COMMANDS)[N]>[2];
export type ResultOf<N extends CommandName> = ReturnType<(typeof COMMANDS)[N]>;

/** 명령 이름이 목록에 있는지(서버가 받은 이름 검사) */
export const isCommandName = (n: unknown): n is CommandName => typeof n === "string" && Object.prototype.hasOwnProperty.call(COMMANDS, n);

/** 명령 실행. 끝나면 기한 규칙을 판정한다(repository.mutate와 같은 순서). */
export function runCommand<N extends CommandName>(db: Db, actorId: string | null, name: N, args: ArgsOf<N>, ctx: CommandContext): ResultOf<N> {
  if (ctx.server && !ctx.internal && SERVER_INTERNAL.has(name)) throw new DomainError("FORBIDDEN", "서버 전용 명령");
  const cmd = COMMANDS[name] as unknown as Command<ArgsOf<N>, ResultOf<N>>;
  const r = cmd(db, actorId, args, ctx);
  E.applyDeadlines(db, ctx.now);
  return r;
}
