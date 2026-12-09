// 상태 전이 엔진 시험. 정본 행(00 7.1, 7.2, 05 계약 상태 전이)마다 다음 상태와 알림 ID를 확인한다.
import { describe, expect, it } from "vitest";
import * as E from "@/domain/engine";
import { TEST_VALUES } from "@/domain/testValues";
import type { Db } from "@/domain/types";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";

const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const DAY = 86_400_000;
const C1 = T.client1.id, P1 = T.partner1.id, P2 = T.partner2.id, P3 = T.partner3.id, OP = T.operator.id;

/** 계정만 있는 db */
function base(): Db {
  const db = buildSeed(NOW, "모집 중 0개");
  return db;
}
const input = {
  title: "시험 프로젝트", category: "웹 개발", workType: "외주" as const, description: "설명", skills: ["React"],
  fileNames: [], budget: { kind: "fixed" as const, min: 1000 }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-20",
};
const events = (db: Db, from = 0) => db.notifications.slice(from).map((n) => `${n.eventId}:${n.userId}`).sort();

function openProject(db: Db) {
  const id = E.saveProjectDraft(db, C1, input, NOW);
  E.submitProject(db, C1, id, NOW, "2026-12-02");
  E.reviewProject(db, OP, id, "통과", "", NOW);
  return id;
}
const app = (db: Db, partner: string, pid: string) =>
  E.submitApplication(db, partner, pid, { proposedAmount: 1000, period: "2주", message: "지원합니다" }, NOW);

describe("프로젝트 상태(00 7.1)", () => {
  it("임시 저장 -> 검수 중, 알림 없음", () => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, input, NOW);
    const n = db.notifications.length;
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    expect(E.getProject(db, id).status).toBe("검수 중");
    expect(db.notifications.length).toBe(n);
  });
  it("임시 저장 지우기 -> 프로젝트 없음", () => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, input, NOW);
    E.deleteProjectDraft(db, C1, id);
    expect(db.projects.find((p) => p.id === id)).toBeUndefined();
  });
  it("제출 때 필수 항목과 모집 마감일(오늘 뒤)을 확인한다(02 단계 표)", () => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, { ...input, recruitDeadline: "2026-12-02" }, NOW);
    expect(() => E.submitProject(db, C1, id, NOW, "2026-12-02")).toThrow(/recruitDeadline/);
    expect(E.validateProjectStep({}, 1, "2026-12-02")).toEqual(["title", "category", "workType"]);
    expect(E.validateProjectStep({}, 2, "2026-12-02")).toEqual(["description"]);
  });
  it.each([
    ["통과", "모집 중", ["N-04"]],
    ["보완 요청", "보완 요청", ["N-02"]],
    ["반려", "반려", ["N-03"]],
  ] as const)("검수 %s -> %s", (decision, next, ev) => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, input, NOW);
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    const n = db.notifications.length;
    E.reviewProject(db, OP, id, decision, "사유", NOW);
    expect(E.getProject(db, id).status).toBe(next);
    expect(events(db, n).filter((e) => e.startsWith(ev[0]))).toEqual([`${ev[0]}:${C1}`]);
  });
  it("검수 통과는 분야가 같은 파트너에게 N-06", () => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, input, NOW);
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    const n = db.notifications.length;
    E.reviewProject(db, OP, id, "통과", "", NOW);
    expect(events(db, n)).toEqual([`N-04:${C1}`, `N-06:${P1}`, `N-06:${P3}`].sort());
  });
  it("보완 요청 -> 다시 제출 -> 검수 중, 알림 없음", () => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, input, NOW);
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    E.reviewProject(db, OP, id, "보완 요청", "사유", NOW);
    const n = db.notifications.length;
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    expect(E.getProject(db, id).status).toBe("검수 중");
    expect(db.notifications.length).toBe(n);
  });
  it.each(["검수 중", "보완 요청"] as const)("%s에서 프로젝트 취소, 알림 없음", (st) => {
    const db = base();
    const id = E.saveProjectDraft(db, C1, input, NOW);
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    if (st === "보완 요청") E.reviewProject(db, OP, id, "보완 요청", "사유", NOW);
    const n = db.notifications.length;
    E.cancelProject(db, C1, id, NOW);
    expect(E.getProject(db, id).status).toBe("프로젝트 취소");
    expect(db.notifications.length).toBe(n);
  });
  it("모집 마감(지원자 있음) -> N-11, 임시 저장 지원 삭제 N-35", () => {
    const db = base();
    const id = openProject(db);
    app(db, P1, id);
    E.saveApplicationDraft(db, P2, id, { period: "1주" }, NOW);
    const n = db.notifications.length;
    E.closeRecruit(db, id, NOW, C1);
    expect(E.getProject(db, id).status).toBe("모집 마감");
    expect(events(db, n)).toEqual([`N-11:${C1}`, `N-35:${P2}`].sort());
    expect(db.applications.filter((a) => a.projectId === id && a.status === "임시 저장")).toHaveLength(0);
  });
  it("모집 마감(지원자 0명) -> 무지원 종료, N-11 없이 N-12만", () => {
    const db = base();
    const id = openProject(db);
    const n = db.notifications.length;
    E.closeRecruit(db, id, NOW, C1);
    expect(E.getProject(db, id).status).toBe("무지원 종료");
    expect(events(db, n)).toEqual([`N-12:${C1}`]);
  });
  it("모집 중 프로젝트 취소 -> 지원 종료(N-33), 임시 저장 삭제(N-35)", () => {
    const db = base();
    const id = openProject(db);
    const a = app(db, P1, id);
    E.saveApplicationDraft(db, P2, id, { period: "1주" }, NOW);
    const n = db.notifications.length;
    E.cancelProject(db, C1, id, NOW);
    expect(E.getProject(db, id).status).toBe("프로젝트 취소");
    expect(E.getApplication(db, a).status).toBe("지원 종료");
    expect(events(db, n)).toEqual([`N-33:${P1}`, `N-35:${P2}`].sort());
  });
  it("계약 중 프로젝트 취소 -> 계약 C-03(N-28), 프로젝트 취소(N-33)", () => {
    const db = base();
    const id = openProject(db);
    const a = app(db, P1, id);
    const b = app(db, P3, id);
    const c = E.selectApplicant(db, C1, a, NOW);
    const n = db.notifications.length;
    E.cancelProject(db, C1, id, NOW);
    expect(E.getContract(db, c).cancelType).toBe("C-03");
    expect(E.getApplication(db, a).status).toBe("계약 불성립");
    expect(E.getApplication(db, b).status).toBe("지원 종료");
    expect(E.getProject(db, id).status).toBe("프로젝트 취소");
    expect(events(db, n)).toEqual([`N-28:${C1}`, `N-28:${P1}`, `N-33:${P3}`].sort());
  });
  it("진행 중 프로젝트는 취소할 수 없다(00 8절 권한 표)", () => {
    const db = buildSeed(NOW);
    const p = db.projects.find((x) => x.status === "진행 중")!;
    expect(() => E.cancelProject(db, p.clientId, p.id, NOW)).toThrow(/할 수 없음/);
  });
});

describe("지원 상태(00 7.2)", () => {
  it("임시 저장 -> 제출됨(N-08), 같은 요청 키는 한 번만(R-05)", () => {
    const db = base();
    const id = openProject(db);
    const n = db.notifications.length;
    const a1 = E.submitApplication(db, P1, id, { period: "2주", message: "m" }, NOW, "k1");
    const a2 = E.submitApplication(db, P1, id, { period: "2주", message: "m" }, NOW, "k1");
    expect(a1).toBe(a2);
    expect(E.getApplication(db, a1).status).toBe("제출됨");
    expect(events(db, n)).toEqual([`N-08:${C1}`]);
  });
  it("제출 뒤 두 번째 제출은 막는다", () => {
    const db = base();
    const id = openProject(db);
    app(db, P1, id);
    expect(() => app(db, P1, id)).toThrow(/할 수 없음/);
  });
  it("필수 항목(기간, 메시지)을 확인한다", () => {
    expect(E.validateApplication({})).toEqual(["period", "message"]);
  });
  it("제출됨 -> 지원 취소(N-09)", () => {
    const db = base();
    const id = openProject(db);
    const a = app(db, P1, id);
    const n = db.notifications.length;
    E.withdrawApplication(db, P1, a, NOW);
    expect(E.getApplication(db, a).status).toBe("지원 취소");
    expect(events(db, n)).toEqual([`N-09:${C1}`]);
  });
  it("모집 마감에서 마지막 지원 취소 -> 무지원 종료(N-12)", () => {
    const db = base();
    const id = openProject(db);
    const a = app(db, P1, id);
    E.closeRecruit(db, id, NOW, C1);
    const n = db.notifications.length;
    E.withdrawApplication(db, P1, a, NOW);
    expect(E.getProject(db, id).status).toBe("무지원 종료");
    expect(events(db, n)).toEqual([`N-09:${C1}`, `N-12:${C1}`].sort());
  });
  it("선정된 지원은 취소할 수 없다", () => {
    const db = base();
    const id = openProject(db);
    const a = app(db, P1, id);
    E.selectApplicant(db, C1, a, NOW);
    expect(() => E.withdrawApplication(db, P1, a, NOW)).toThrow(/할 수 없음/);
  });
});

describe("계약 상태(05)", () => {
  function selected() {
    const db = base();
    const pid = openProject(db);
    E.saveApplicationDraft(db, P2, pid, { period: "1주" }, NOW);
    const a = app(db, P1, pid);
    const b = app(db, P3, pid);
    const n = db.notifications.length;
    const c = E.selectApplicant(db, C1, a, NOW);
    return { db, pid, a, b, c, n };
  }
  it("선정 -> 프로젝트 계약 중, 지원 선정, 계약 서명 대기(N-13), 임시 저장 삭제(N-35)", () => {
    const { db, pid, a, c, n } = selected();
    expect(E.getProject(db, pid).status).toBe("계약 중");
    expect(E.getApplication(db, a).status).toBe("선정");
    expect(E.getContract(db, c).status).toBe("서명 대기");
    expect(E.getContract(db, c).terms.amount).toBe(1000);
    expect(events(db, n)).toEqual([`N-13:${P1}`, `N-35:${P2}`].sort());
  });
  it("확정 -> 서명 대기 유지(N-15 양측)", () => {
    const { db, c } = selected();
    const n = db.notifications.length;
    E.confirmContract(db, C1, c, NOW);
    expect(events(db, n)).toEqual([`N-15:${C1}`, `N-15:${P1}`].sort());
  });
  it("확정 전에는 서명할 수 없다", () => {
    const { db, c } = selected();
    expect(() => E.signContract(db, P1, c, NOW)).toThrow(/확정 전/);
  });
  it("한쪽 서명 -> N-15(서명하지 않은 당사자), 양측 서명 -> 결제 대기(N-14 다른 유효 지원자, N-37)", () => {
    const { db, c } = selected();
    E.confirmContract(db, C1, c, NOW);
    let n = db.notifications.length;
    E.signContract(db, P1, c, NOW);
    expect(events(db, n)).toEqual([`N-15:${C1}`]);
    n = db.notifications.length;
    E.signContract(db, C1, c, NOW);
    expect(E.getContract(db, c).status).toBe("결제 대기");
    expect(events(db, n)).toEqual([`N-14:${P3}`, `N-37:${C1}`].sort());
  });
  it("수정 요청(N-34), 고침은 확정과 서명을 지운다(N-15)", () => {
    const { db, c } = selected();
    E.confirmContract(db, C1, c, NOW);
    E.signContract(db, P1, c, NOW);
    let n = db.notifications.length;
    E.requestContractChange(db, P1, c, "기간을 늘려 주십시오", NOW);
    expect(events(db, n)).toEqual([`N-34:${C1}`]);
    n = db.notifications.length;
    E.editContract(db, C1, c, { period: "3주" }, NOW);
    const k = E.getContract(db, c);
    expect([k.clientConfirmedAt, k.partnerSignedAt]).toEqual([null, null]);
    expect(events(db, n)).toEqual([`N-15:${P1}`]);
  });
  it.each([
    ["C-01 계약 거절", (db: Db, c: string) => E.rejectContract(db, P1, c, NOW), "C-01", ["N-16:" + C1]],
    ["C-03 결제 전 취소", (db: Db, c: string) => E.cancelContractBeforePayment(db, C1, c, NOW), "C-03", ["N-28:" + C1, "N-28:" + P1]],
  ])("%s -> 계약 취소, 지원 계약 불성립, 프로젝트 모집 마감", (_n, run, type, ev) => {
    const { db, pid, a, c } = selected();
    const n = db.notifications.length;
    run(db, c);
    expect(E.getContract(db, c).cancelType).toBe(type);
    expect(E.getApplication(db, a).status).toBe("계약 불성립");
    expect(E.getProject(db, pid).status).toBe("모집 마감");
    expect(events(db, n)).toEqual([...ev].sort());
  });
  it("계약 불성립 뒤 유효 지원자 0명이면 무지원 종료(N-12)", () => {
    const db = base();
    const pid = openProject(db);
    const a = app(db, P1, pid);
    const c = E.selectApplicant(db, C1, a, NOW);
    E.rejectContract(db, P1, c, NOW);
    expect(E.getProject(db, pid).status).toBe("무지원 종료");
  });
  function signed() {
    const s = selected();
    E.confirmContract(s.db, C1, s.c, NOW);
    E.signContract(s.db, C1, s.c, NOW);
    E.signContract(s.db, P1, s.c, NOW);
    return s;
  }
  it("모의 결제 성공 -> 진행 중(N-18), 계약 성립, 다른 제출 지원 미선정(알림 없음), 프로젝트 진행 중", () => {
    const { db, pid, a, b, c } = signed();
    const n = db.notifications.length;
    expect(E.payContract(db, C1, c, NOW, "pay1")).toBe("성공");
    expect(E.payContract(db, C1, c, NOW, "pay1")).toBe("성공"); // R-05
    expect(E.getContract(db, c).status).toBe("진행 중");
    expect(E.getApplication(db, a).status).toBe("계약 성립");
    expect(E.getApplication(db, b).status).toBe("미선정");
    expect(E.getProject(db, pid).status).toBe("진행 중");
    expect(events(db, n)).toEqual([`N-18:${C1}`, `N-18:${P1}`].sort());
    expect(db.payments.filter((p) => p.result === "성공")).toHaveLength(1);
  });
  it("모의 결제 실패 -> 결제 대기 유지(N-19)", () => {
    const { db, c } = signed();
    db.nextPaymentFails = true;
    const n = db.notifications.length;
    expect(E.payContract(db, C1, c, NOW)).toBe("실패");
    expect(E.getContract(db, c).status).toBe("결제 대기");
    expect(events(db, n)).toEqual([`N-19:${C1}`]);
    expect(db.nextPaymentFails).toBe(false);
  });
  it("미팅 요청(N-10), 상태 변화 없음", () => {
    const db = base();
    const pid = openProject(db);
    const a = app(db, P1, pid);
    const n = db.notifications.length;
    E.requestMeeting(db, C1, a, NOW);
    expect(E.getApplication(db, a).status).toBe("제출됨");
    expect(events(db, n)).toEqual([`N-10:${P1}`]);
  });
  it("다른 사람은 서명할 수 없다", () => {
    const { db, c } = selected();
    E.confirmContract(db, C1, c, NOW);
    expect(() => E.signContract(db, P3, c, NOW)).toThrow(/당사자가 아님/);
  });
});

describe("기한(00 R-08, 시험용 값)", () => {
  it("모집 마감일이 지나면 모집 마감", () => {
    const db = base();
    const id = openProject(db);
    app(db, P1, id);
    expect(E.applyDeadlines(db, new Date("2026-12-20T23:00:00+09:00").getTime())).toBe(false);
    expect(E.applyDeadlines(db, new Date("2026-12-21T00:00:01+09:00").getTime())).toBe(true);
    expect(E.getProject(db, id).status).toBe("모집 마감");
  });
  it("서명 기한이 지나면 C-02(N-17 양측)", () => {
    const db = base();
    const pid = openProject(db);
    const a = app(db, P1, pid);
    const c = E.selectApplicant(db, C1, a, NOW);
    const n = db.notifications.length;
    E.applyDeadlines(db, NOW + TEST_VALUES.signDeadlineMs + 1);
    expect(E.getContract(db, c).cancelType).toBe("C-02");
    expect(events(db, n).filter((e) => e.startsWith("N-17"))).toEqual([`N-17:${C1}`, `N-17:${P1}`].sort());
  });
  it("결제 기한이 지나면 C-07(N-36 양측)", () => {
    const db = base();
    const pid = openProject(db);
    const a = app(db, P1, pid);
    const c = E.selectApplicant(db, C1, a, NOW);
    E.confirmContract(db, C1, c, NOW);
    E.signContract(db, C1, c, NOW);
    E.signContract(db, P1, c, NOW + DAY);
    E.applyDeadlines(db, NOW + DAY + TEST_VALUES.paymentDeadlineMs - 1);
    expect(E.getContract(db, c).status).toBe("결제 대기");
    E.applyDeadlines(db, NOW + DAY + TEST_VALUES.paymentDeadlineMs + 1);
    expect(E.getContract(db, c).cancelType).toBe("C-07");
  });
});

describe("대화방과 계정", () => {
  it("직거래 경고 판정", () => {
    expect(E.looksLikeDirectDeal("010-1234-5678로 연락 주세요")).toBe(true);
    expect(E.looksLikeDirectDeal("계좌 110-123-456789")).toBe(true);
    expect(E.looksLikeDirectDeal("메일 a@b.com")).toBe(true);
    expect(E.looksLikeDirectDeal("내일 일정 공유드립니다")).toBe(false);
  });
  it("메시지 보내기(N-32 받는 사람), 당사자 아니면 막음", () => {
    const db = buildSeed(NOW);
    const c = db.contracts.find((x) => x.status === "진행 중")!;
    const n = db.notifications.length;
    E.sendMessage(db, c.clientId, `contract:${c.id}`, "안녕하세요", NOW);
    expect(events(db, n)).toEqual([`N-32:${c.partnerId}`]);
    expect(() => E.sendMessage(db, P2 === c.partnerId ? P3 : P2, `contract:${c.id}`, "x", NOW)).toThrow(/당사자/);
  });
  it("가입: 이메일 형식과 중복 오류, 인증 메일, 만료", () => {
    const db = base();
    expect(() => E.startEmailSignup(db, T.client1.email, NOW)).toThrow(/이미 가입/);
    expect(() => E.startEmailSignup(db, "not-an-email", NOW)).toThrow(/email/);
    const token = E.startEmailSignup(db, " New@Test.workbridge ", NOW, "B-02");
    const mail = E.mailOf(db, token)!;
    expect(mail).toMatchObject({ to: "new@test.workbridge", kind: "인증 메일", next: "B-02" });
    expect(db.accounts.some((a) => a.email === "new@test.workbridge")).toBe(false); // 계정은 남은 단계를 마칠 때 만든다
    expect(E.openMail(db, token, NOW + TEST_VALUES.mailValidMs + 1)).toBe("만료");
    expect(E.mailState(db, token, "인증 메일", NOW + TEST_VALUES.mailValidMs + 1)).toBe("만료");
    expect(E.mailState(db, token, "비밀번호 재설정", NOW)).toBe("없음");
    expect(E.mailState(db, "없는 링크", "인증 메일", NOW)).toBe("없음");
  });
  it("가입: 남은 단계를 마치면 계정, 약관 기록, N-01. 쓴 링크는 다시 못 쓴다", () => {
    const db = base();
    const token = E.startEmailSignup(db, "new@test.workbridge", NOW);
    const input = { token, name: "새 회원", role: "partner" as const, category: "디자인", terms: true, marketing: false };
    expect(() => E.completeSignup(db, { ...input, terms: false }, NOW)).toThrow(/terms/);
    expect(() => E.completeSignup(db, { ...input, name: " " }, NOW)).toThrow(/name/);
    expect(() => E.completeSignup(db, { ...input, category: "" }, NOW)).toThrow(/category/);
    expect(() => E.completeSignup(db, input, NOW + TEST_VALUES.mailValidMs + 1)).toThrow(/만료/);
    const id = E.completeSignup(db, input, NOW);
    expect(E.getAccount(db, id)).toMatchObject({ role: "partner", emailVerified: true, socialLinked: false, profile: { category: "디자인" }, consent: { termsAt: NOW, marketing: false } });
    expect(events(db).filter((e) => e === `N-01:${id}`)).toHaveLength(1);
    expect(E.mailState(db, token, "인증 메일", NOW)).toBe("사용함");
    expect(() => E.completeSignup(db, input, NOW)).toThrow(/사용함/);
    // 그 사이 같은 이메일로 다른 경로 가입이 끝났으면 중복
    const t2 = E.sendMail(db, "dup@test.workbridge", "인증 메일", NOW);
    E.completeSignup(db, { socialEmail: "dup@test.workbridge", name: "소셜", role: "client", terms: true, marketing: true }, NOW);
    expect(() => E.completeSignup(db, { ...input, token: t2 }, NOW)).toThrow(/이미 가입/);
  });
  it("가입: 소셜 경로는 이메일 확인 없이 연결된 계정, 경로가 없으면 오류", () => {
    const db = base();
    const id = E.completeSignup(db, { socialEmail: "Social@Test.workbridge", name: "소셜 회원", role: "client", terms: true, marketing: true }, NOW);
    expect(E.getAccount(db, id)).toMatchObject({ email: "social@test.workbridge", socialLinked: true, emailVerified: true, profile: { category: "" } });
    expect(() => E.completeSignup(db, { socialEmail: "x", name: "a", role: "client", terms: true, marketing: false }, NOW)).toThrow(/email/);
    expect(() => E.completeSignup(db, { name: "a", role: "client", terms: true, marketing: false }, NOW)).toThrow(/경로/);
    expect(E.linkSocial(db, T.client1.email)).toBe(T.client1.id);
    expect(E.getAccount(db, T.client1.id).socialLinked).toBe(true);
  });
  it("메일 다시 보내기는 간격 안이면 보내지 않고, 복귀 의도를 이어받는다", () => {
    const db = base();
    E.startEmailSignup(db, "new@test.workbridge", NOW, "B-01");
    expect(E.resendMail(db, "new@test.workbridge", "인증 메일", NOW + 1000)).toBe("간격");
    expect(E.resendMail(db, "new@test.workbridge", "인증 메일", NOW + TEST_VALUES.resendGapMs)).toBe("보냄");
    expect(db.mails.at(-1)!.next).toBe("B-01");
    // 이전 링크는 만료된다
    const [first, second] = db.mails.filter((m) => m.to === "new@test.workbridge");
    expect(E.mailState(db, first.token, "인증 메일", NOW + TEST_VALUES.resendGapMs)).toBe("만료");
    expect(E.mailState(db, second.token, "인증 메일", NOW + TEST_VALUES.resendGapMs)).toBe("유효");
    expect(E.resendMail(db, "other@test.workbridge", "인증 메일", NOW)).toBe("보냄");
    expect(db.mails.at(-1)!.next).toBeUndefined();
  });
  it("비밀번호 찾기: 계정이 없어도 같은 결과, 링크는 한 번만", () => {
    const db = base();
    const before = db.mails.length;
    expect(E.requestPasswordReset(db, "nobody@test.workbridge", NOW)).toBe("보냄");
    expect(db.mails.length).toBe(before);
    expect(() => E.requestPasswordReset(db, "bad", NOW)).toThrow(/email/);
    expect(E.requestPasswordReset(db, T.client1.email, NOW)).toBe("보냄");
    expect(E.requestPasswordReset(db, T.client1.email, NOW + 1)).toBe("간격");
    const token = db.mails.at(-1)!.token;
    expect(() => E.resetPassword(db, token, NOW + TEST_VALUES.mailValidMs + 1)).toThrow(/만료/);
    expect(E.resetPassword(db, token, NOW)).toBe(T.client1.id);
    expect(E.mailState(db, token, "비밀번호 재설정", NOW)).toBe("사용함");
    expect(() => E.resetPassword(db, token, NOW)).toThrow(/사용함/);
  });
  it("비밀번호와 이메일 형식(시험용 규칙 B2-2)", () => {
    expect(E.passwordOk("abcd1234")).toBe(true);
    expect(["abc123", "abcdefgh", "12345678", ""].map(E.passwordOk)).toEqual([false, false, false, false]);
    expect(E.emailOk("a@b.co")).toBe(true);
    expect(E.emailOk("a@b")).toBe(false);
    expect(E.accountByEmail(base(), " CLIENT1@test.workbridge")?.id).toBe(T.client1.id);
  });
});

describe("예시 데이터", () => {
  it("기본 세트는 그림 상태에 필요한 상태를 모두 가진다", () => {
    const db = buildSeed(NOW);
    const ps = new Set(db.projects.map((p) => p.status));
    for (const s of ["임시 저장", "검수 중", "보완 요청", "반려", "모집 중", "모집 마감", "무지원 종료", "계약 중", "진행 중", "완료", "프로젝트 취소"]) {
      expect(ps.has(s as never), s).toBe(true);
    }
    const cs = db.contracts.map((c) => c.status);
    for (const s of ["서명 대기", "결제 대기", "진행 중", "완료 승인 대기", "분쟁", "완료", "계약 취소"]) expect(cs, s).toContain(s);
    expect(db.contracts.some((c) => c.status === "서명 대기" && !c.clientConfirmedAt)).toBe(true);
    expect(db.contracts.some((c) => c.status === "서명 대기" && c.clientConfirmedAt)).toBe(true);
    expect(db.applications.some((a) => a.status === "임시 저장")).toBe(true);
    expect(E.applyDeadlines(db, NOW)).toBe(false); // 만들자마자 기한이 지난 기록이 없다
  });
  it.each([["모집 중 0개", 0], ["모집 중 1개", 1], ["기본", 5]] as const)("%s 세트의 모집 중 프로젝트 수", (set, count) => {
    expect(buildSeed(NOW, set).projects.filter((p) => p.status === "모집 중")).toHaveLength(count);
  });
});
