// 묶음 4 시험: 05 계약 상태 전이 표 행마다 다음 상태와 알림 ID(표 구동), 알림 읽음, 메시지 신고, 알림 도착 화면 표(04 이벤트 표 37행),
// 대상이 끝난 알림, 알림 묶음, 지원자 정렬과 묶음.
import { describe, expect, it } from "vitest";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";
import { applicantGroups, sortApplicants } from "@/domain/display";
import * as E from "@/domain/engine";
import { destinationOf, groupNotifications, notificationText, projectIdOf, rowDestination, targetEnded, unreadCount } from "@/domain/notify";
import { NOTIFY_TEXT } from "@/copy/b4";
import type { Account, Db, Notification } from "@/domain/types";

const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const HOUR = 3_600_000;
const C1 = T.client1.id, P1 = T.partner1.id, P3 = T.partner3.id;
const events = (db: Db, from: number) => db.notifications.slice(from).map((n) => `${n.eventId}:${n.userId}`).sort();
const title = (db: Db, t: string) => db.projects.find((p) => p.title === t)!;
const contractOf = (db: Db, t: string) => db.contracts.filter((c) => c.projectId === title(db, t).id).at(-1)!;

// ---------- 05 계약 상태 전이 표 ----------

interface Row {
  name: string;
  /** 시험 db를 해당 행의 "현재 상태"까지 만든다 */
  setup: (db: Db, c: string) => void;
  act: (db: Db, c: string) => unknown;
  contract: string;
  project: string;
  application: string;
  notify: string[];
}

/** 모집 중 프로젝트 하나에 지원 두 개(P1, P3), P1을 선정한 계약 */
function fresh() {
  const db = buildSeed(NOW, "모집 중 0개");
  const pid = E.saveProjectDraft(db, C1, { title: "표 구동 프로젝트", category: "웹 개발", workType: "외주", description: "설명", skills: [], fileNames: [], budget: { kind: "fixed", min: 1000 }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-20" }, NOW);
  E.submitProject(db, C1, pid, NOW, "2026-12-02");
  E.reviewProject(db, T.operator.id, pid, "통과", "", NOW);
  const a1 = E.submitApplication(db, P1, pid, { proposedAmount: 1000, period: "2주", message: "지원" }, NOW);
  E.submitApplication(db, P3, pid, { proposedAmount: 1200, period: "2주", message: "지원" }, NOW);
  const c = E.selectApplicant(db, C1, a1, NOW);
  return { db, pid, a1, c };
}
const confirm = (db: Db, c: string) => E.confirmContract(db, C1, c, NOW);
const signBoth = (db: Db, c: string) => { confirm(db, c); E.signContract(db, C1, c, NOW); E.signContract(db, P1, c, NOW); };

const ROWS: Row[] = [
  { name: "서명 대기: 클라이언트가 확정", setup: () => {}, act: (db, c) => confirm(db, c), contract: "서명 대기", project: "계약 중", application: "선정", notify: [`N-15:${C1}`, `N-15:${P1}`] },
  { name: "서명 대기: 한쪽 서명", setup: confirm, act: (db, c) => E.signContract(db, P1, c, NOW), contract: "서명 대기", project: "계약 중", application: "선정", notify: [`N-15:${C1}`] },
  { name: "서명 대기: 파트너가 수정 요청", setup: confirm, act: (db, c) => E.requestContractChange(db, P1, c, "기간 조정", NOW), contract: "서명 대기", project: "계약 중", application: "선정", notify: [`N-34:${C1}`] },
  { name: "서명 대기: 클라이언트가 고침(확정 지움)", setup: confirm, act: (db, c) => E.editContract(db, C1, c, { period: "3주" }, NOW), contract: "서명 대기", project: "계약 중", application: "선정", notify: [`N-15:${P1}`] },
  { name: "서명 대기: 클라이언트 취소 C-03", setup: () => {}, act: (db, c) => E.cancelContractBeforePayment(db, C1, c, NOW), contract: "계약 취소", project: "모집 마감", application: "계약 불성립", notify: [`N-28:${C1}`, `N-28:${P1}`] },
  { name: "서명 대기: 파트너 거절 C-01", setup: () => {}, act: (db, c) => E.rejectContract(db, P1, c, NOW), contract: "계약 취소", project: "모집 마감", application: "계약 불성립", notify: [`N-16:${C1}`] },
  { name: "서명 대기: 서명 기한 경과 C-02", setup: () => {}, act: (db) => E.applyDeadlines(db, NOW + 8 * 24 * HOUR), contract: "계약 취소", project: "모집 마감", application: "계약 불성립", notify: [`N-17:${C1}`, `N-17:${P1}`] },
  { name: "서명 대기: 양측 서명", setup: (db, c) => { confirm(db, c); E.signContract(db, P1, c, NOW); }, act: (db, c) => E.signContract(db, C1, c, NOW), contract: "결제 대기", project: "계약 중", application: "선정", notify: [`N-14:${P3}`, `N-37:${C1}`] },
  { name: "결제 대기: 결제 실패", setup: (db, c) => { signBoth(db, c); db.nextPaymentFails = true; }, act: (db, c) => E.payContract(db, C1, c, NOW), contract: "결제 대기", project: "계약 중", application: "선정", notify: [`N-19:${C1}`] },
  { name: "결제 대기: 결제 전 취소 C-03", setup: signBoth, act: (db, c) => E.cancelContractBeforePayment(db, C1, c, NOW), contract: "계약 취소", project: "모집 마감", application: "계약 불성립", notify: [`N-28:${C1}`, `N-28:${P1}`] },
  { name: "결제 대기: 결제 기한 경과 C-07", setup: signBoth, act: (db) => E.applyDeadlines(db, NOW + 4 * 24 * HOUR), contract: "계약 취소", project: "모집 마감", application: "계약 불성립", notify: [`N-36:${C1}`, `N-36:${P1}`] },
  { name: "결제 대기: 결제 성공(진행 시작)", setup: signBoth, act: (db, c) => E.payContract(db, C1, c, NOW), contract: "진행 중", project: "진행 중", application: "계약 성립", notify: [`N-18:${C1}`, `N-18:${P1}`] },
];

describe("05 계약 상태 전이 표(표 구동): 다음 상태와 알림 ID", () => {
  it.each(ROWS)("$name", (row) => {
    const { db, pid, a1, c } = fresh();
    row.setup(db, c);
    const n = db.notifications.length;
    row.act(db, c);
    expect(E.getContract(db, c).status).toBe(row.contract);
    expect(E.getProject(db, pid).status).toBe(row.project);
    expect(E.getApplication(db, a1).status).toBe(row.application);
    // 서명 기한과 결제 기한 행은 시각 이동으로 다른 알림(모집 마감일 등)이 섞이지 않는지도 본다
    expect(events(db, n).filter((e) => !e.startsWith("N-12") && !e.startsWith("N-11"))).toEqual([...row.notify].sort());
  });

  it("행 수: 이번 판이 실행하는 05 전이 12행", () => {
    expect(ROWS).toHaveLength(12);
  });

  it("미확정 금액이면 확정할 수 없다(제안 금액이 없으면 클라이언트가 입력)", () => {
    const { db, c } = fresh();
    E.editContract(db, C1, c, { amount: null }, NOW);
    expect(() => E.confirmContract(db, C1, c, NOW)).toThrow(/amount/);
  });

  it("계약 거절 뒤 파트너는 서명할 수 없다", () => {
    const { db, c } = fresh();
    E.rejectContract(db, P1, c, NOW);
    expect(() => E.signContract(db, P1, c, NOW)).toThrow(/상태/);
  });
});

// ---------- 알림 읽음 ----------

describe("알림 읽음(04 단계 4행)", () => {
  it("본인 알림만 읽음으로 바꾸고, 이미 읽은 알림은 시각을 바꾸지 않는다", () => {
    const db = buildSeed(NOW);
    const mineIds = db.notifications.filter((n) => n.userId === C1).map((n) => n.id);
    const otherId = db.notifications.find((n) => n.userId === P1)!.id;
    E.markNotificationsRead(db, C1, [mineIds[0], otherId], NOW);
    expect(db.notifications.find((n) => n.id === mineIds[0])!.readAt).toBe(NOW);
    expect(db.notifications.find((n) => n.id === otherId)!.readAt).toBeNull();
    E.markNotificationsRead(db, C1, [mineIds[0]], NOW + 5);
    expect(db.notifications.find((n) => n.id === mineIds[0])!.readAt).toBe(NOW);
  });
});

// ---------- 메시지 신고(9절) ----------

describe("메시지 신고", () => {
  function chat() {
    const db = buildSeed(NOW);
    const c = contractOf(db, "결제 연동 모듈 개발");
    const thread = `contract:${c.id}`;
    const m = db.messages.find((x) => x.thread === thread && x.senderId === P3)!;
    return { db, thread, m };
  }
  it("상대 메시지를 신고하면 기록만 남는다", () => {
    const { db, m } = chat();
    E.reportMessage(db, C1, m.id);
    expect(m.reported).toBe(true);
  });
  it("자기 메시지, 당사자가 아닌 사람, 없는 메시지는 신고할 수 없다", () => {
    const { db, m } = chat();
    expect(() => E.reportMessage(db, P3, m.id)).toThrow(/자기/);
    expect(() => E.reportMessage(db, P1, m.id)).toThrow(/당사자/);
    expect(() => E.reportMessage(db, C1, "없음")).toThrow(/메시지/);
  });
  it("대화방 신고는 상대가 보낸 메시지를 모두 표시하고 건수를 돌려준다", () => {
    const { db, thread } = chat();
    E.sendMessage(db, P3, thread, "한 번 더 보냅니다.", NOW);
    expect(E.reportThread(db, C1, thread)).toBe(2);
    expect(db.messages.filter((x) => x.thread === thread && x.senderId === P3).every((x) => x.reported)).toBe(true);
    expect(db.messages.filter((x) => x.thread === thread && x.senderId === C1).some((x) => x.reported)).toBe(false);
    expect(() => E.reportThread(db, P1, thread)).toThrow(/당사자/);
  });
  it("상대 메시지가 없으면 0건", () => {
    const db = buildSeed(NOW);
    const a = db.applications.find((x) => x.status === "제출됨")!;
    expect(E.reportThread(db, C1, `application:${a.id}`)).toBe(0);
  });
  it("직거래 경고: 전화번호, 계좌번호, 이메일 형식", () => {
    expect(E.looksLikeDirectDeal("010-1234-5678로 전화 주세요")).toBe(true);
    expect(E.looksLikeDirectDeal("계좌는 110-123-456789 입니다")).toBe(true);
    expect(E.looksLikeDirectDeal("a.b@example.com 으로 보내세요")).toBe(true);
    expect(E.looksLikeDirectDeal("일정은 다음 주 화요일입니다")).toBe(false);
  });
});

// ---------- 알림 도착 화면(04 이벤트 표 37행) ----------

describe("알림 도착 화면 표(04 이벤트 표)", () => {
  const db = buildSeed(NOW);
  const proj = title(db, "쇼핑몰 상품 상세 페이지 개편");
  const app = db.applications.find((a) => a.projectId === proj.id)!;
  const run = contractOf(db, "관리자 페이지 화면 개발");
  const cut = contractOf(db, "예약 알림 메시지 기능 개발");
  const client = db.accounts.find((a) => a.id === C1) as Account;
  const partner = db.accounts.find((a) => a.id === P1) as Account;
  const mk = (eventId: string, targetType: Notification["targetType"], targetId: string): Notification => ({ id: "x", userId: C1, eventId, targetType, targetId, createdAt: NOW, readAt: null });

  // [이벤트, 대상 종류, 대상 ID, 보는 사람, 도착 경로]
  const CASES: [string, Notification["targetType"], string, Account, string][] = [
    ["N-01", "account", client.id, client, "/signup/done/"],
    ["N-02", "project", proj.id, client, `/projects/new/?step=1&id=${proj.id}`],
    ["N-03", "project", proj.id, client, "/me/projects/"],
    ["N-04", "project", proj.id, client, `/projects/view/?id=${proj.id}`],
    ["N-05", "project", proj.id, partner, `/projects/view/?id=${proj.id}`],
    ["N-06", "project", proj.id, partner, `/projects/view/?id=${proj.id}`],
    ["N-07", "project", proj.id, partner, `/projects/view/?id=${proj.id}`],
    ["N-08", "application", app.id, client, `/applications/view/?id=${app.id}`],
    ["N-09", "application", app.id, client, `/projects/applicants/?id=${proj.id}`],
    ["N-10", "application", app.id, partner, `/chat/?application=${app.id}`],
    ["N-11", "project", proj.id, client, `/projects/applicants/?id=${proj.id}`],
    ["N-12", "project", proj.id, client, "/me/projects/"],
    ["N-13", "contract", run.id, partner, `/contracts/view/?id=${run.id}`],
    ["N-14", "project", proj.id, partner, "/me/applications/"],
    ["N-15", "contract", run.id, partner, `/contracts/view/?id=${run.id}`],
    ["N-16", "contract", run.id, client, `/projects/applicants/?id=${run.projectId}`],
    ["N-17", "contract", run.id, client, `/projects/applicants/?id=${run.projectId}`],
    ["N-17", "contract", run.id, partner, "/me/applications/"],
    ["N-18", "contract", run.id, partner, `/contracts/progress/?id=${run.id}`],
    ["N-19", "contract", run.id, client, `/contracts/pay/?id=${run.id}`],
    ["N-20", "contract", run.id, partner, `/contracts/progress/?id=${run.id}`],
    ["N-21", "contract", run.id, client, `/contracts/deliverable/?id=${run.id}`],
    ["N-22", "contract", run.id, partner, `/contracts/progress/?id=${run.id}`],
    ["N-23", "contract", run.id, client, `/contracts/deliverable/?id=${run.id}`],
    ["N-24", "contract", run.id, partner, `/contracts/progress/?id=${run.id}`],
    // N-38: 결정 K8(2026-12-02)로 더한 합의 취소 요청 알림
    ["N-38", "contract", run.id, partner, `/contracts/progress/?id=${run.id}`],
    ["N-25", "contract", run.id, partner, "/me/settlements/"],
    ["N-26", "contract", run.id, partner, `/contracts/dispute/?id=${run.id}`],
    ["N-27", "contract", run.id, client, `/contracts/dispute/?id=${run.id}`],
    // N-28: C-03은 클라이언트 지원자 목록, 파트너 내 지원 현황. C-04~C-06은 계약서 화면(분쟁 조정 C-05 계약)
    ["N-28", "contract", cut.id, client, `/contracts/view/?id=${cut.id}`],
    // N-29, N-30은 리뷰 작성 화면(H-23), N-31은 받은 리뷰(H-24)(04 이벤트 표)
    ["N-29", "contract", run.id, client, `/contracts/review/?id=${run.id}`],
    ["N-30", "contract", run.id, partner, `/contracts/review/?id=${run.id}`],
    ["N-31", "contract", run.id, partner, "/me/reviews/"],
    ["N-32", "contract", run.id, partner, `/chat/?contract=${run.id}`],
    ["N-32", "application", app.id, partner, `/chat/?application=${app.id}`],
    ["N-33", "project", proj.id, partner, "/me/applications/"],
    ["N-34", "contract", run.id, client, `/contracts/view/?id=${run.id}`],
    ["N-35", "project", proj.id, partner, "/me/applications/"],
    ["N-36", "contract", run.id, client, `/projects/applicants/?id=${run.projectId}`],
    ["N-36", "contract", run.id, partner, "/me/applications/"],
    ["N-37", "contract", run.id, client, `/contracts/pay/?id=${run.id}`],
  ];

  it.each(CASES)("%s(%s, %s) 보는 사람 %#", (ev, tt, tid, who, path) => {
    expect(destinationOf(db, who, mk(ev, tt, tid))).toBe(path);
  });
  it("N-28 C-03은 역할로 나뉜다(클라이언트 지원자 목록, 파트너 내 지원 현황)", () => {
    const d2 = structuredClone(db);
    d2.contracts.find((c) => c.id === run.id)!.cancelType = "C-03";
    expect(destinationOf(d2, client, mk("N-28", "contract", run.id))).toBe(`/projects/applicants/?id=${run.projectId}`);
    expect(destinationOf(d2, partner, mk("N-28", "contract", run.id))).toBe("/me/applications/");
  });
  it("모델에 없는 이벤트는 HOME", () => {
    expect(destinationOf(db, client, mk("N-99", "account", client.id))).toBe("/");
  });
  it("04 이벤트 표 38행 모두 알림 내용 글이 있다", () => {
    const ids = Array.from({ length: 38 }, (_, i) => `N-${String(i + 1).padStart(2, "0")}`);
    expect(Object.keys(NOTIFY_TEXT).sort()).toEqual(ids);
    for (const id of ids) expect(CASES.some(([ev]) => ev === id), `도착 표에 ${id}`).toBe(true);
  });
  it("projectIdOf: 대상 종류별", () => {
    expect(projectIdOf(db, mk("N-04", "project", proj.id))).toBe(proj.id);
    expect(projectIdOf(db, mk("N-08", "application", app.id))).toBe(proj.id);
    expect(projectIdOf(db, mk("N-13", "contract", run.id))).toBe(run.projectId);
    expect(projectIdOf(db, mk("N-04", "project", "없음"))).toBeNull();
    expect(projectIdOf(db, mk("N-01", "account", client.id))).toBeNull();
  });
});

// ---------- 대상이 끝난 알림(04 예외 2행) ----------

describe("대상이 끝난 알림", () => {
  const db = buildSeed(NOW);
  const mk = (eventId: string, targetType: Notification["targetType"], targetId: string): Notification => ({ id: "x", userId: P1, eventId, targetType, targetId, createdAt: NOW, readAt: null });
  const closed = title(db, "설문 결과 데이터 시각화"); // 모집 마감
  const open = title(db, "쇼핑몰 상품 상세 페이지 개편");
  const cancelled = db.projects.find((p) => p.status === "프로젝트 취소")!;
  const noApp = title(db, "명함 디자인"); // 무지원 종료

  it("추천 프로젝트(N-05~N-07)는 모집 중이 아니면 끝난 것", () => {
    for (const ev of ["N-05", "N-06", "N-07"]) {
      expect(targetEnded(db, mk(ev, "project", closed.id))).toBe(true);
      expect(targetEnded(db, mk(ev, "project", open.id))).toBe(false);
    }
  });
  it("검수 통과(N-04)는 취소와 무지원 종료만 끝난 것", () => {
    expect(targetEnded(db, mk("N-04", "project", cancelled.id))).toBe(true);
    expect(targetEnded(db, mk("N-04", "project", noApp.id))).toBe(true);
    expect(targetEnded(db, mk("N-04", "project", closed.id))).toBe(false);
  });
  it("기록이 없으면 끝난 것(삭제)", () => {
    expect(targetEnded(db, mk("N-04", "project", "없음"))).toBe(true);
    expect(targetEnded(db, mk("N-08", "application", "없음"))).toBe(true);
    expect(targetEnded(db, mk("N-13", "contract", "없음"))).toBe(true);
  });
  it("새 지원자(N-08)는 지원 취소나 프로젝트 취소면 끝난 것", () => {
    const d = structuredClone(db);
    const a = d.applications.find((x) => x.projectId === open.id && x.status === "제출됨")!;
    expect(targetEnded(d, mk("N-08", "application", a.id))).toBe(false);
    a.status = "지원 취소";
    expect(targetEnded(d, mk("N-08", "application", a.id))).toBe(true);
    a.status = "제출됨";
    d.projects.find((p) => p.id === open.id)!.status = "프로젝트 취소";
    expect(targetEnded(d, mk("N-08", "application", a.id))).toBe(true);
  });
  it("계약 알림(N-13, N-15, N-19, N-34, N-37)은 계약 취소면 끝난 것", () => {
    const d = structuredClone(db);
    const c = contractOf(d, "관리자 페이지 화면 개발");
    for (const ev of ["N-13", "N-15", "N-19", "N-34", "N-37"]) expect(targetEnded(d, mk(ev, "contract", c.id))).toBe(false);
    c.status = "계약 취소";
    for (const ev of ["N-13", "N-15", "N-19", "N-34", "N-37"]) expect(targetEnded(d, mk(ev, "contract", c.id))).toBe(true);
  });
  it("도착 화면이 끝난 상태를 보이는 알림은 끝난 것이 아니다(N-33, N-12, 가입 알림)", () => {
    expect(targetEnded(db, mk("N-33", "project", cancelled.id))).toBe(false);
    expect(targetEnded(db, mk("N-12", "project", noApp.id))).toBe(false);
    expect(targetEnded(db, mk("N-01", "account", P1))).toBe(false);
  });
  it("프로젝트가 사라진 계약 알림은 끝난 것", () => {
    const d = structuredClone(db);
    const c = contractOf(d, "관리자 페이지 화면 개발");
    d.projects = d.projects.filter((p) => p.id !== c.projectId);
    expect(targetEnded(d, mk("N-18", "contract", c.id))).toBe(true);
  });
});

// ---------- 알림 묶음(04 예외 3행) ----------

describe("알림 묶음", () => {
  const nt = (id: string, eventId: string, targetId: string, at: number, read = false, targetType: Notification["targetType"] = "application"): Notification =>
    ({ id, userId: C1, eventId, targetType, targetId, createdAt: at, readAt: read ? at : null });

  it("같은 프로젝트의 새 지원자(N-08)가 묶음 시간 안에 여러 번이면 한 줄로 묶는다", () => {
    const db = buildSeed(NOW, "모집 중 0개");
    const pid = "p-x";
    db.projects.push({ ...title(buildSeed(NOW), "쇼핑몰 상품 상세 페이지 개편"), id: pid });
    db.applications.push(
      ...[1, 2, 3].map((i) => ({ id: `a-x${i}`, projectId: pid, partnerId: P1, status: "제출됨" as const, proposedAmount: 1, period: "1주", message: "m", portfolioNames: [], submittedAt: NOW, updatedAt: NOW })),
    );
    const list = [nt("n1", "N-08", "a-x1", NOW), nt("n2", "N-08", "a-x2", NOW + 10 * 60_000), nt("n3", "N-08", "a-x3", NOW + 20 * 60_000)];
    const rows = groupNotifications(db, list);
    expect(rows).toHaveLength(1);
    expect(rows[0].count).toBe(3);
    expect(rows[0].ids[0]).toBe("n3");
    expect(notificationText(db, rows[0])).toBe("새 지원자 3명: 쇼핑몰 상품 상세 페이지 개편");
    expect(rowDestination(db, db.accounts.find((a) => a.id === C1)!, rows[0])).toBe(`/projects/applicants/?id=${pid}`);
    // 묶음 시간 밖이면 따로
    expect(groupNotifications(db, list, 5 * 60_000)).toHaveLength(3);
    // 읽은 알림과 읽지 않은 알림은 섞지 않는다
    expect(groupNotifications(db, [nt("n1", "N-08", "a-x1", NOW, true), nt("n2", "N-08", "a-x2", NOW + 1000)])).toHaveLength(2);
    // 한 건이면 묶지 않고 그 지원서 상세로 간다
    const one = groupNotifications(db, [list[0]]);
    expect(one[0].count).toBe(1);
    expect(notificationText(db, one[0])).toBe("새 지원자가 있습니다: 쇼핑몰 상품 상세 페이지 개편");
    expect(rowDestination(db, db.accounts.find((a) => a.id === C1)!, one[0])).toBe("/applications/view/?id=a-x1");
  });
  it("묶는 이벤트는 N-08과 N-32만이다. 새 메시지는 같은 대화방끼리 묶는다", () => {
    const db = buildSeed(NOW);
    const c = contractOf(db, "결제 연동 모듈 개발");
    const list = [nt("m1", "N-32", c.id, NOW, false, "contract"), nt("m2", "N-32", c.id, NOW + 1000, false, "contract"), nt("o1", "N-15", c.id, NOW, false, "contract"), nt("o2", "N-15", c.id, NOW + 1000, false, "contract")];
    const rows = groupNotifications(db, list);
    expect(rows).toHaveLength(3);
    expect(notificationText(db, rows.find((r) => r.latest.eventId === "N-32")!)).toBe("새 메시지 2건: 결제 연동 모듈 개발");
    expect(notificationText(db, rows.find((r) => r.latest.eventId === "N-15")!)).toBe("계약서 서명이 필요합니다: 결제 연동 모듈 개발");
  });
  it("N-01은 프로젝트 제목 없이 글만 나온다. 알림 목록은 최신순이고 읽지 않은 수를 센다", () => {
    const db = buildSeed(NOW);
    const list = [nt("a", "N-01", C1, NOW, true, "account"), nt("b", "N-01", C1, NOW + 5, false, "account")];
    const rows = groupNotifications(db, list);
    expect(rows.map((r) => r.latest.id)).toEqual(["b", "a"]);
    expect(notificationText(db, rows[0])).toBe("가입이 완료되었습니다.");
    expect(unreadCount(list)).toBe(1);
  });
});

// ---------- 지원자 목록(H-06) ----------

describe("지원자 정렬과 묶음", () => {
  const db = buildSeed(NOW);
  const open = title(db, "쇼핑몰 상품 상세 페이지 개편");
  it("지원순은 제출이 빠른 순, 제안 금액 낮은순은 금액 오름차순(금액 없음은 맨 뒤)", () => {
    const list = db.applications.filter((a) => a.projectId === open.id && a.status === "제출됨");
    expect(sortApplicants(list, "지원순").map((a) => a.partnerId)).toEqual([P1, P3]);
    expect(sortApplicants(list, "제안 금액 낮은순").map((a) => a.proposedAmount)).toEqual([1_400_000, 1_600_000]);
    const noAmount = { ...list[0], id: "z", proposedAmount: null };
    expect(sortApplicants([noAmount, ...list], "제안 금액 낮은순").at(-1)!.id).toBe("z");
    // 금액이 같으면 지원순
    const same = [{ ...list[1], proposedAmount: 5 }, { ...list[0], proposedAmount: 5 }];
    expect(sortApplicants(same, "제안 금액 낮은순").map((a) => a.partnerId)).toEqual([P1, P3]);
  });
  it("표에는 제출됨과 선정 계열, 접힌 묶음에는 미선정, 지원 취소, 지원 종료만, 임시 저장은 보이지 않는다", () => {
    const d = structuredClone(db);
    const [a1, a2] = d.applications.filter((a) => a.projectId === open.id && a.status === "제출됨");
    a2.status = "지원 취소";
    const g = applicantGroups(d.applications, open.id, "지원순");
    expect(g.main.map((a) => a.id)).toEqual([a1.id]);
    expect(g.folded.map((a) => a.id)).toEqual([a2.id]);
    // 임시 저장(P2의 지원서)은 어느 쪽에도 없다
    expect([...g.main, ...g.folded].some((a) => a.status === "임시 저장")).toBe(false);
    expect(applicantGroups(d.applications, "없음", "지원순")).toEqual({ main: [], folded: [] });
  });
});
