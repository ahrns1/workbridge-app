import { describe, expect, it } from "vitest";
import { COMMANDS, isCommandName, runCommand, type CommandContext } from "@/domain/commands";
import * as E from "@/domain/engine";
import type { Db } from "@/domain/types";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";

// 설계 09 문서 9절 "commands 시험": 명령 실행 결과가 engine 함수를 직접 부른 결과와 같다.
const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const C1 = T.client1.id, P1 = T.partner1.id, OP = T.operator.id;
const local: CommandContext = { now: NOW, today: "2026-12-02", server: false, testTools: true };
const server: CommandContext = { ...local, server: true, testTools: false };
/** 토스 승인 확인 뒤 api 함수가 부르는 경우 */
const serverInternal: CommandContext = { ...server, internal: true };
const input = {
  title: "시험 프로젝트", category: "웹 개발", workType: "외주" as const, description: "설명", skills: ["React"],
  fileNames: [], budget: { kind: "fixed" as const, min: 1000 }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-20",
};
const appInput = { proposedAmount: 1000, period: "2주", message: "지원합니다" };
const base = (): Db => buildSeed(NOW, "모집 중 0개");

/** 세로 조각(등록, 검수, 지원, 선정, 계약 확정, 서명, 결제)을 engine으로 직접 */
function sliceByEngine(db: Db) {
  const pid = E.saveProjectDraft(db, C1, input, NOW);
  E.submitProject(db, C1, pid, NOW, "2026-12-02");
  E.reviewProject(db, OP, pid, "통과", "", NOW);
  const aid = E.submitApplication(db, P1, pid, appInput, NOW, "k-app");
  const cid = E.selectApplicant(db, C1, aid, NOW);
  E.confirmContract(db, C1, cid, NOW);
  E.signContract(db, P1, cid, NOW, "k-sign-p");
  E.signContract(db, C1, cid, NOW, "k-sign-c");
  E.payContract(db, C1, cid, NOW, "k-pay", "성공");
  E.applyDeadlines(db, NOW);
  return cid;
}

/** 같은 세로 조각을 명령으로 */
function sliceByCommands(db: Db, ctx: CommandContext) {
  const pid = runCommand(db, C1, "saveAndSubmitProject", { input }, ctx);
  runCommand(db, OP, "reviewProject", { projectId: pid, decision: "통과", note: "" }, ctx);
  const aid = runCommand(db, P1, "submitApplication", { projectId: pid, input: appInput, requestKey: "k-app" }, ctx);
  const cid = runCommand(db, C1, "selectApplicant", { applicationId: aid }, ctx);
  runCommand(db, C1, "confirmContract", { contractId: cid }, ctx);
  runCommand(db, P1, "signContract", { contractId: cid, requestKey: "k-sign-p" }, ctx);
  runCommand(db, C1, "signContract", { contractId: cid, requestKey: "k-sign-c" }, ctx);
  runCommand(db, C1, "payContract", { contractId: cid, requestKey: "k-pay", result: "성공" }, ctx.server ? { ...ctx, internal: true } : ctx);
  return cid;
}

describe("명령 목록(설계 09 3절)", () => {
  it("세로 조각: 명령 결과가 engine 직접 호출과 같다(브라우저판, 서버판)", () => {
    const a = base(), b = base(), c = base();
    sliceByEngine(a);
    const cid = sliceByCommands(b, local);
    sliceByCommands(c, server);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(E.getContract(b, cid).status).toBe("진행 중");
  });

  it("같은 요청 키로 다시 보내면 한 번만 처리한다(14절 1)", () => {
    const db = base();
    const pid = runCommand(db, C1, "saveAndSubmitProject", { input }, local);
    runCommand(db, OP, "reviewProject", { projectId: pid, decision: "통과", note: "" }, local);
    const first = runCommand(db, P1, "submitApplication", { projectId: pid, input: appInput, requestKey: "k" }, local);
    const again = runCommand(db, P1, "submitApplication", { projectId: pid, input: appInput, requestKey: "k" }, local);
    expect(again).toBe(first);
    expect(db.applications.filter((x) => x.projectId === pid)).toHaveLength(1);
  });

  it("외부 결제 실패: 실패 기록과 N-19, 계약은 결제 대기 그대로. nextPaymentFails는 건드리지 않는다", () => {
    const db = base();
    const pid = runCommand(db, C1, "saveAndSubmitProject", { input }, local);
    runCommand(db, OP, "reviewProject", { projectId: pid, decision: "통과", note: "" }, local);
    const aid = runCommand(db, P1, "submitApplication", { projectId: pid, input: appInput }, local);
    const cid = runCommand(db, C1, "selectApplicant", { applicationId: aid }, local);
    runCommand(db, C1, "confirmContract", { contractId: cid }, local);
    runCommand(db, P1, "signContract", { contractId: cid }, local);
    runCommand(db, C1, "signContract", { contractId: cid }, local);
    db.nextPaymentFails = true;
    expect(runCommand(db, C1, "payContract", { contractId: cid, result: "실패" }, serverInternal)).toBe("실패");
    expect(db.nextPaymentFails).toBe(true);
    expect(E.getContract(db, cid).status).toBe("결제 대기");
    expect(db.notifications.some((n) => n.eventId === "N-19" && n.userId === C1)).toBe(true);
  });

  it("로그인하지 않으면 실행자가 필요한 명령은 FORBIDDEN", () => {
    expect(() => runCommand(base(), null, "saveProjectDraft", { input }, server)).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
  });

  it("서버판: 가입 명령 6개 거부(D10), 결제는 승인 결과 없이 거부", () => {
    const db = base();
    for (const n of ["startEmailSignup", "resendMail", "completeSignup", "requestPasswordReset", "resetPassword", "linkSocial"] as const) {
      expect(() => runCommand(db, null, n, {} as never, server), n).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
    }
    expect(() => runCommand(db, C1, "payContract", { contractId: "x" }, server)).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
  });

  it("서버판: 브라우저 요청이 결제 결과를 넣어 보내도 거부한다(결제 우회 차단)", () => {
    const db = base();
    const pid = runCommand(db, C1, "saveAndSubmitProject", { input }, local);
    runCommand(db, OP, "reviewProject", { projectId: pid, decision: "통과", note: "" }, local);
    const aid = runCommand(db, P1, "submitApplication", { projectId: pid, input: appInput }, local);
    const cid = runCommand(db, C1, "selectApplicant", { applicationId: aid }, local);
    runCommand(db, C1, "confirmContract", { contractId: cid }, local);
    runCommand(db, P1, "signContract", { contractId: cid }, local);
    runCommand(db, C1, "signContract", { contractId: cid }, local);
    expect(() => runCommand(db, C1, "payContract", { contractId: cid, result: "성공" }, server)).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
    expect(E.getContract(db, cid).status).toBe("결제 대기");
    expect(db.payments).toHaveLength(0);
  });

  it("브라우저판: result를 넣어 보내도 무시하고 모의 결제 규칙(nextPaymentFails)을 따른다", () => {
    const db = base();
    const pid = runCommand(db, C1, "saveAndSubmitProject", { input }, local);
    runCommand(db, OP, "reviewProject", { projectId: pid, decision: "통과", note: "" }, local);
    const aid = runCommand(db, P1, "submitApplication", { projectId: pid, input: appInput }, local);
    const cid = runCommand(db, C1, "selectApplicant", { applicationId: aid }, local);
    runCommand(db, C1, "confirmContract", { contractId: cid }, local);
    runCommand(db, P1, "signContract", { contractId: cid }, local);
    runCommand(db, C1, "signContract", { contractId: cid }, local);
    db.nextPaymentFails = true;
    expect(runCommand(db, C1, "payContract", { contractId: cid, result: "성공" }, local)).toBe("실패");
  });

  it("시험 도구: 꺼져 있으면 거부, 서버판은 운영자만", () => {
    const db = base();
    expect(() => runCommand(db, OP, "setNextPaymentFails", { on: true }, server)).toThrow(/꺼져/);
    const on = { ...server, testTools: true };
    expect(() => runCommand(db, C1, "setNextPaymentFails", { on: true }, on)).toThrow(/운영자만/);
    runCommand(db, OP, "setNextPaymentFails", { on: true }, on);
    expect(db.nextPaymentFails).toBe(true);
  });

  it("resetData와 jump: db를 예시 데이터로 바꾸고 jump는 로그인할 계정을 돌려준다", () => {
    const db = base();
    runCommand(db, C1, "resetData", { set: "기본" }, local);
    expect(db).toEqual(buildSeed(NOW, "기본"));
    expect(runCommand(db, null, "jump", { id: "H-17-a" }, local)).toBe(P1);
    expect(() => runCommand(db, null, "jump", { id: "없는 상태" }, local)).toThrow(expect.objectContaining({ code: "NOT_FOUND" }));
  });

  it("명령 이름 검사", () => {
    expect(isCommandName("sendMessage")).toBe(true);
    expect(isCommandName("toString")).toBe(false);
    expect(isCommandName(3)).toBe(false);
    expect(Object.keys(COMMANDS)).toHaveLength(49);
  });
});
