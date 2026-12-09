// 묶음 6 시험(운영자 화면 H-31~H-34): 02 등록 검수 행, 06 리뷰 신고 검토 행, 메시지 신고 처리, 대기 목록, 운영자 이동, 예시 데이터 작업 마감일.
// 판정 행마다 다음 상태와 알림 ID를 함께 확인한다(표 구동). 분쟁 조정 행은 묶음 5 시험이 확인한다.
import { describe, expect, it } from "vitest";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";
import { afterLogin, ROUTES } from "@/app/routes";
import * as E from "@/domain/engine";
import { pendingDisputes, pendingMessageReports, pendingReviewReports, pendingReviews } from "@/domain/operator";
import type { Db } from "@/domain/types";

const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const C1 = T.client1.id, P1 = T.partner1.id, P2 = T.partner2.id, P3 = T.partner3.id, OP = T.operator.id;
const events = (db: Db, from: number) => db.notifications.slice(from).map((n) => `${n.eventId}:${n.userId}`).sort();
const byTitle = (db: Db, title: string) => db.projects.find((p) => p.title === title)!;
const reviewing = (db: Db) => byTitle(db, "고객 문의 챗봇 기획");

describe("02 등록 검수 행(표 구동): 다음 상태와 알림 ID", () => {
  const ROWS: { name: string; decision: "통과" | "보완 요청" | "반려"; status: string; notify: (db: Db) => string[]; note: string }[] = [
    // 통과는 클라이언트에게 N-04, 같은 분야 파트너에게 N-06(마케팅 수신 동의한 파트너 전원이 대상이라 시드의 웹 개발 파트너 P1, P3)
    { name: "검수 중: 통과(N-04, N-06)", decision: "통과", status: "모집 중", note: "", notify: () => [`N-04:${C1}`, `N-06:${P1}`, `N-06:${P3}`] },
    { name: "검수 중: 보완 요청(N-02)", decision: "보완 요청", status: "보완 요청", note: "업무 범위를 더 적으십시오.", notify: () => [`N-02:${C1}`] },
    { name: "검수 중: 반려(N-03)", decision: "반려", status: "반려", note: "이용 규칙에 맞지 않습니다.", notify: () => [`N-03:${C1}`] },
  ];
  for (const r of ROWS) {
    it(r.name, () => {
      const db = buildSeed(NOW);
      const p = reviewing(db);
      const before = db.notifications.length;
      E.reviewProject(db, OP, p.id, r.decision, r.note, NOW);
      expect(p.status).toBe(r.status);
      expect(events(db, before)).toEqual(r.notify(db).sort());
      expect(p.reviewNote).toBe(r.decision === "통과" ? "" : r.note);
    });
  }

  it("보완 요청과 반려는 사유가 비면 판정하지 않는다(TX-H31-19). 통과는 사유가 없어도 된다", () => {
    const db = buildSeed(NOW);
    const p = reviewing(db);
    expect(() => E.reviewProject(db, OP, p.id, "반려", "   ", NOW)).toThrow(/note/);
    expect(() => E.reviewProject(db, OP, p.id, "보완 요청", "", NOW)).toThrow(/note/);
    expect(p.status).toBe("검수 중");
    E.reviewProject(db, OP, p.id, "통과", "", NOW);
    expect(p.status).toBe("모집 중");
  });

  it("운영자가 아니면 판정하지 못하고, 검수 중이 아니면 두 번 판정하지 못한다", () => {
    const db = buildSeed(NOW);
    const p = reviewing(db);
    expect(() => E.reviewProject(db, C1, p.id, "통과", "", NOW)).toThrow(/operator/);
    E.reviewProject(db, OP, p.id, "통과", "", NOW);
    expect(() => E.reviewProject(db, OP, p.id, "반려", "사유", NOW)).toThrow();
  });
});

/** 완료 계약에서 파트너 P2가 받은 클라이언트 리뷰(예시 데이터에서 공개됨) */
const received = (db: Db) => db.reviews.find((r) => r.targetId === P2 && r.authorId === C1)!;

describe("06 리뷰 신고 검토 행(표 구동): 신고 표시와 가림", () => {
  const ROWS: { name: string; decision: "위반" | "위반 아님"; hidden: boolean; visible: boolean }[] = [
    { name: "신고된 리뷰: 위반이면 가린다", decision: "위반", hidden: true, visible: false },
    { name: "신고된 리뷰: 위반 아님이면 유지한다", decision: "위반 아님", hidden: false, visible: true },
  ];
  for (const r of ROWS) {
    it(r.name, () => {
      const db = buildSeed(NOW);
      const rv = received(db);
      E.reportReview(db, P2, rv.id);
      expect(pendingReviewReports(db).map((x) => x.id)).toEqual([rv.id]);
      const before = db.notifications.length;
      E.moderateReview(db, OP, rv.id, r.decision);
      expect(rv.hidden).toBe(r.hidden);
      expect(rv.reported).toBe(false);
      expect(pendingReviewReports(db)).toEqual([]);
      // 가린 리뷰는 평점에서 빠진다(공개된 리뷰가 하나뿐이면 평점이 없다)
      expect(E.ratingOf(db, P2)?.count ?? 0).toBe(r.visible ? 1 : 0);
      expect(db.notifications.length).toBe(before); // 결과 알림은 [미확정 신고 사유]
    });
  }

  it("신고되지 않은 리뷰와 비운영자는 판정하지 못한다", () => {
    const db = buildSeed(NOW);
    const rv = received(db);
    expect(() => E.moderateReview(db, OP, rv.id, "위반")).toThrow();
    E.reportReview(db, P2, rv.id);
    expect(() => E.moderateReview(db, P2, rv.id, "위반")).toThrow(/operator/);
  });
});

describe("메시지 신고 처리(H-34, 00 6절 120행)", () => {
  /** 분쟁 계약 대화방에 직거래 유도 메시지를 보내고 클라이언트가 신고한다 */
  function reported() {
    const db = buildSeed(NOW);
    const c = db.contracts.find((x) => x.status === "분쟁")!;
    const id = E.sendMessage(db, P3, `contract:${c.id}`, "카카오톡으로 연락 주세요. 010-1234-5678", NOW);
    E.reportMessage(db, C1, id);
    return { db, id };
  }

  it("신고하면 신고한 사람이 남고 대기 목록에 들어간다", () => {
    const { db, id } = reported();
    const m = db.messages.find((x) => x.id === id)!;
    expect(m.reportedBy).toBe(C1);
    expect(E.reporterOf(db, m)).toBe(C1);
    expect(pendingMessageReports(db).map((x) => x.id)).toEqual([id]);
  });

  it("처리 결과를 기록하면 대기 목록에서 빠지고 처리 기록이 남는다. 메시지와 알림은 바꾸지 않는다", () => {
    const { db, id } = reported();
    const before = db.notifications.length;
    const body = db.messages.find((x) => x.id === id)!.body;
    E.handleMessageReport(db, OP, id, NOW + 1000);
    const m = db.messages.find((x) => x.id === id)!;
    expect(m.reported).toBe(false);
    expect(m.handled).toEqual({ by: OP, at: NOW + 1000 });
    expect(m.body).toBe(body);
    expect(db.notifications.length).toBe(before);
    expect(pendingMessageReports(db)).toEqual([]);
  });

  it("운영자만 처리하고, 신고된 메시지만 처리한다. 처리한 메시지를 다시 신고하면 처리 기록이 지워진다", () => {
    const { db, id } = reported();
    expect(() => E.handleMessageReport(db, C1, id, NOW)).toThrow(/operator/);
    const other = db.messages.find((x) => !x.reported)!;
    expect(() => E.handleMessageReport(db, OP, other.id, NOW)).toThrow(/신고/);
    E.handleMessageReport(db, OP, id, NOW);
    expect(() => E.handleMessageReport(db, OP, id, NOW)).toThrow(/신고/);
    E.reportMessage(db, C1, id);
    expect(db.messages.find((x) => x.id === id)!.handled).toBeUndefined();
    expect(pendingMessageReports(db).length).toBe(1);
  });

  it("대화방 위쪽 신고(reportThread)도 신고한 사람을 남기고, 기록이 없던 옛 신고는 상대 당사자로 본다", () => {
    const db = buildSeed(NOW);
    const c = db.contracts.find((x) => x.status === "분쟁")!;
    expect(E.reportThread(db, C1, `contract:${c.id}`)).toBeGreaterThan(0);
    const m = db.messages.find((x) => x.reported)!;
    expect(m.reportedBy).toBe(C1);
    delete m.reportedBy;
    expect(E.reporterOf(db, m)).toBe(m.senderId === P3 ? C1 : P3);
    const orphan = { ...m, thread: "contract:없음" };
    expect(E.reporterOf(db, orphan)).toBeNull();
  });
});

describe("운영자 대기 목록", () => {
  it("검수 대기는 검수 중 프로젝트만, 오래된 것부터 보인다", () => {
    const db = buildSeed(NOW);
    expect(pendingReviews(db).map((p) => p.title)).toEqual(["고객 문의 챗봇 기획"]);
    const id = E.saveProjectDraft(db, C1, { title: "더 나중 프로젝트", category: "웹 개발", workType: "외주", description: "설명", skills: [], fileNames: [], budget: { kind: "none" }, period: "1주", workMode: "원격", recruitDeadline: "2026-12-20" }, NOW);
    E.submitProject(db, C1, id, NOW, "2026-12-02");
    expect(pendingReviews(db).map((p) => p.title)).toEqual(["고객 문의 챗봇 기획", "더 나중 프로젝트"]);
  });

  it("분쟁 대기는 분쟁 상태 계약만 접수가 오래된 것부터 보이고, 조정하면 빠진다", () => {
    const db = buildSeed(NOW);
    const list = pendingDisputes(db);
    expect(list.length).toBe(1);
    expect(list[0].status).toBe("분쟁");
    const run = db.contracts.find((c) => c.status === "진행 중")!;
    E.fileDispute(db, run.clientId, run.id, NOW);
    expect(pendingDisputes(db).map((c) => c.id)).toEqual([list[0].id, run.id]);
    E.resolveDispute(db, OP, list[0].id, { kind: "재개" }, NOW);
    expect(pendingDisputes(db).map((c) => c.id)).toEqual([run.id]);
  });
});

describe("운영자 이동과 예시 데이터", () => {
  it("운영자가 로그인하면 복귀 의도와 상관없이 운영자 HOME(등록 검수 대기 목록)으로 간다", () => {
    const db = buildSeed(NOW);
    const op = db.accounts.find((a) => a.id === OP)!;
    expect(afterLogin(null, op)).toBe(ROUTES.opReview());
    expect(afterLogin("B-01", op)).toBe(ROUTES.opReview());
    expect(afterLogin("B-01", db.accounts.find((a) => a.id === C1)!)).toBe(ROUTES.newProject());
  });

  it("운영자 주소는 id와 상태 값을 쿼리로 받는다", () => {
    expect(ROUTES.opReview()).toBe("/operator/review/");
    expect(ROUTES.opReview("p-1", "reject")).toBe("/operator/review/?id=p-1&mode=reject");
    expect(ROUTES.opDispute("c-1", "ratio")).toBe("/operator/dispute/?id=c-1&mode=ratio");
    expect(ROUTES.opReviewReport("r-1")).toBe("/operator/review-report/?id=r-1");
    expect(ROUTES.opMessageReport("m-1")).toBe("/operator/message-report/?id=m-1");
  });

  it("예시 데이터의 계약은 모두 작업 마감일이 있다(하이파이 H-08, H-10 그림의 [날짜]). 완료 계약의 마감일도 비어 있지 않다", () => {
    const db = buildSeed(NOW);
    expect(db.contracts.length).toBeGreaterThan(5);
    for (const c of db.contracts) expect(c.terms.dueDate, c.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
