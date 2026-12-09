// 묶음 5 시험: 05 계약 상태 전이 표의 결과물, 완료 승인, 분쟁, 합의 취소 행(표 구동), 06 리뷰 자격 표, 리뷰 공개와 답글과 신고, 정산, 알림 설정.
// 각 행마다 다음 상태와 알림 ID를 함께 확인한다.
import { describe, expect, it } from "vitest";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";
import * as E from "@/domain/engine";
import { destinationOf } from "@/domain/notify";
import { TEST_VALUES } from "@/domain/testValues";
import type { Db } from "@/domain/types";

const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const DAY = 86_400_000;
const C1 = T.client1.id, P1 = T.partner1.id, P3 = T.partner3.id, OP = T.operator.id;
const events = (db: Db, from: number) => db.notifications.slice(from).map((n) => `${n.eventId}:${n.userId}`).sort();
const NOTE = { note: "결과물을 전달드립니다.", fileNames: ["결과.zip"] };
const STARS = { stars: 5, items: [5, 4, 5, 4], text: "수고하셨습니다." };

/** 진행 중 계약 하나(금액 1,000원): 등록, 지원, 선정, 확정, 양측 서명, 모의 결제까지 */
function running() {
  const db = buildSeed(NOW, "모집 중 0개");
  const pid = E.saveProjectDraft(db, C1, { title: "표 구동 프로젝트", category: "웹 개발", workType: "외주", description: "설명", skills: [], fileNames: [], budget: { kind: "fixed", min: 1000 }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-20" }, NOW);
  E.submitProject(db, C1, pid, NOW, "2026-12-02");
  E.reviewProject(db, OP, pid, "통과", "", NOW);
  const a = E.submitApplication(db, P1, pid, { proposedAmount: 1000, period: "2주", message: "지원" }, NOW);
  const c = E.selectApplicant(db, C1, a, NOW);
  E.confirmContract(db, C1, c, NOW);
  E.signContract(db, C1, c, NOW);
  E.signContract(db, P1, c, NOW);
  E.payContract(db, C1, c, NOW);
  return { db, pid, c };
}
const waiting = (db: Db, c: string) => E.submitDeliverable(db, P1, c, NOTE, NOW);
const disputed = (db: Db, c: string) => E.fileDispute(db, C1, c, NOW);
const BOTH = (e: string) => [`${e}:${C1}`, `${e}:${P1}`];

interface Row {
  name: string;
  setup: (db: Db, c: string) => void;
  act: (db: Db, c: string) => unknown;
  contract: string;
  project: string;
  cancelType?: string;
  notify: string[];
}

const ROWS: Row[] = [
  { name: "진행 중: 파트너가 결과물을 제출한다", setup: () => {}, act: waiting, contract: "완료 승인 대기", project: "진행 중", notify: [`N-21:${C1}`] },
  { name: "완료 승인 대기: 클라이언트가 결과물 수정을 요청한다", setup: waiting, act: (db, c) => E.requestRevision(db, C1, c, NOW), contract: "진행 중", project: "진행 중", notify: [`N-22:${P1}`] },
  { name: "완료 승인 대기: 클라이언트가 완료 승인을 한다", setup: waiting, act: (db, c) => E.approveCompletion(db, C1, c, NOW), contract: "완료", project: "완료", notify: [...BOTH("N-24"), `N-25:${P1}`, ...BOTH("N-29")] },
  { name: "완료 승인 대기: 확인 기한이 지난다(자동 완료 승인)", setup: waiting, act: (db) => E.applyDeadlines(db, NOW + TEST_VALUES.confirmDeadlineMs + 1), contract: "완료", project: "완료", notify: [...BOTH("N-24"), `N-25:${P1}`, ...BOTH("N-29")] },
  { name: "진행 중: 당사자가 분쟁을 접수한다", setup: () => {}, act: disputed, contract: "분쟁", project: "진행 중", notify: BOTH("N-26") },
  { name: "완료 승인 대기: 당사자가 분쟁을 접수한다", setup: waiting, act: (db, c) => E.fileDispute(db, P1, c, NOW), contract: "분쟁", project: "진행 중", notify: BOTH("N-26") },
  { name: "분쟁: 운영자가 재개를 결정한다", setup: disputed, act: (db, c) => E.resolveDispute(db, OP, c, { kind: "재개" }, NOW), contract: "진행 중", project: "진행 중", notify: BOTH("N-27") },
  { name: "분쟁: 운영자가 부분 정산을 결정한다(C-05)", setup: disputed, act: (db, c) => E.resolveDispute(db, OP, c, { kind: "부분 정산", ratio: 60 }, NOW), contract: "계약 취소", project: "프로젝트 취소", cancelType: "C-05", notify: [...BOTH("N-27"), ...BOTH("N-28"), ...BOTH("N-29")] },
  { name: "분쟁: 운영자가 전액 환불을 결정한다(C-06)", setup: disputed, act: (db, c) => E.resolveDispute(db, OP, c, { kind: "전액 환불" }, NOW), contract: "계약 취소", project: "프로젝트 취소", cancelType: "C-06", notify: [...BOTH("N-27"), ...BOTH("N-28"), ...BOTH("N-29")] },
  { name: "진행 중: 양측이 합의해 취소한다(C-04)", setup: (db, c) => E.requestMutualCancel(db, C1, c, 60, NOW), act: (db, c) => E.respondMutualCancel(db, P1, c, true, NOW), contract: "계약 취소", project: "프로젝트 취소", cancelType: "C-04", notify: [...BOTH("N-28"), ...BOTH("N-29")] },
  { name: "완료 승인 대기: 양측이 합의해 취소한다(C-04)", setup: (db, c) => { waiting(db, c); E.requestMutualCancel(db, P1, c, 60, NOW); }, act: (db, c) => E.respondMutualCancel(db, C1, c, true, NOW), contract: "계약 취소", project: "프로젝트 취소", cancelType: "C-04", notify: [...BOTH("N-28"), ...BOTH("N-29")] },
  { name: "분쟁: 양측이 합의해 취소한다(C-04)", setup: (db, c) => { disputed(db, c); E.requestMutualCancel(db, C1, c, 60, NOW); }, act: (db, c) => E.respondMutualCancel(db, P1, c, true, NOW), contract: "계약 취소", project: "프로젝트 취소", cancelType: "C-04", notify: [...BOTH("N-28"), ...BOTH("N-29")] },
];

describe("05 계약 상태 전이 표 묶음 5 행(표 구동): 다음 상태와 알림 ID", () => {
  it.each(ROWS)("$name", (row) => {
    const { db, pid, c } = running();
    row.setup(db, c);
    const n = db.notifications.length;
    row.act(db, c);
    const k = E.getContract(db, c);
    expect(k.status).toBe(row.contract);
    expect(E.getProject(db, pid).status).toBe(row.project);
    expect(k.cancelType).toBe(row.cancelType ?? null);
    expect(events(db, n)).toEqual([...row.notify].sort());
  });

  it("행 수: 이번 묶음이 실행하는 05 전이 12행", () => {
    expect(ROWS).toHaveLength(12);
  });

  it("합의 취소를 거절하면 요청만 지우고 상태와 알림은 그대로다", () => {
    const { db, c } = running();
    E.requestMutualCancel(db, C1, c, 60, NOW);
    const n = db.notifications.length;
    E.respondMutualCancel(db, P1, c, false, NOW);
    expect(E.getContract(db, c).status).toBe("진행 중");
    expect(E.getContract(db, c).mutualCancel).toBeNull();
    expect(db.notifications.length).toBe(n);
  });

  it("확인 기한 전에는 N-23을 한 번만 보낸다(05 참고)", () => {
    const { db, c } = running();
    waiting(db, c);
    const n = db.notifications.length;
    const warnAt = NOW + TEST_VALUES.confirmDeadlineMs - TEST_VALUES.confirmWarnMs + 1;
    expect(E.applyDeadlines(db, warnAt)).toBe(true);
    expect(events(db, n)).toEqual([`N-23:${C1}`]);
    expect(E.applyDeadlines(db, warnAt + 1000)).toBe(false);
    expect(E.getContract(db, c).status).toBe("완료 승인 대기");
  });

  it("자동 완료 승인은 자동 표시를 남기고, 직접 승인은 남기지 않는다", () => {
    const a = running(); waiting(a.db, a.c);
    E.applyDeadlines(a.db, NOW + TEST_VALUES.confirmDeadlineMs + 1);
    expect(E.getContract(a.db, a.c).autoApproved).toBe(true);
    const b = running(); waiting(b.db, b.c); E.approveCompletion(b.db, C1, b.c, NOW);
    expect(E.getContract(b.db, b.c).autoApproved).toBe(false);
  });

  it("수정 요청 뒤 다시 제출하면 확인 기한을 새로 센다", () => {
    const { db, c } = running();
    waiting(db, c);
    E.requestRevision(db, C1, c, NOW + DAY);
    expect(E.getContract(db, c).revisionCount).toBe(1);
    E.submitDeliverable(db, P1, c, { note: "고쳐서 다시 드립니다.", fileNames: [] }, NOW + 6 * DAY);
    expect(E.applyDeadlines(db, NOW + TEST_VALUES.confirmDeadlineMs + 1)).toBe(false);
    expect(E.getContract(db, c).status).toBe("완료 승인 대기");
    expect(E.submittedAtOf(E.getContract(db, c))).toBe(NOW + 6 * DAY);
  });

  it("권한과 상태를 어기면 막는다", () => {
    const { db, c } = running();
    expect(() => E.submitDeliverable(db, C1, c, NOTE, NOW)).toThrow(/파트너/);
    expect(() => E.submitDeliverable(db, P1, c, { note: "  ", fileNames: [] }, NOW)).toThrow(/note/);
    expect(() => E.requestRevision(db, C1, c, NOW)).toThrow(/상태/);
    expect(() => E.approveCompletion(db, C1, c, NOW)).toThrow(/상태/);
    waiting(db, c);
    expect(() => E.approveCompletion(db, P1, c, NOW)).toThrow(/클라이언트/);
    expect(() => E.requestRevision(db, P1, c, NOW)).toThrow(/클라이언트/);
    expect(() => E.fileDispute(db, P3, c, NOW)).toThrow(/당사자/);
    E.fileDispute(db, C1, c, NOW);
    expect(() => E.fileDispute(db, C1, c, NOW)).toThrow(/상태/);
    expect(() => E.resolveDispute(db, C1, c, { kind: "재개" }, NOW)).toThrow(/operator/);
    expect(() => E.resolveDispute(db, OP, c, { kind: "부분 정산", ratio: 0 }, NOW)).toThrow(/ratio/);
    expect(() => E.resolveDispute(db, OP, c, { kind: "부분 정산", ratio: 100 }, NOW)).toThrow(/ratio/);
  });

  it("합의 취소: 요청한 사람은 답할 수 없고, 상대 요청이 있으면 다시 요청할 수 없다", () => {
    const { db, c } = running();
    expect(() => E.respondMutualCancel(db, P1, c, true, NOW)).toThrow(/요청 없음/);
    E.requestMutualCancel(db, C1, c, 60, NOW);
    E.requestMutualCancel(db, C1, c, 60, NOW); // 같은 사람의 두 번째 요청은 아무것도 바꾸지 않는다
    expect(E.getContract(db, c).history.filter((h) => h.event === "합의 취소 요청")).toHaveLength(1);
    expect(() => E.respondMutualCancel(db, C1, c, true, NOW)).toThrow(/요청한 사람/);
    expect(() => E.requestMutualCancel(db, P1, c, 60, NOW)).toThrow(/상대의 합의/);
    expect(() => E.requestMutualCancel(db, P3, c, 60, NOW)).toThrow(/당사자/);
  });

  it("같은 완료 승인 요청을 두 번 보내도 정산은 한 번이다(R-05)", () => {
    const { db, c } = running();
    waiting(db, c);
    E.approveCompletion(db, C1, c, NOW, "k1");
    E.approveCompletion(db, C1, c, NOW, "k1");
    expect(db.settlements.filter((s) => s.contractId === c)).toHaveLength(1);
  });
});

describe("정산(05 단계 11행)", () => {
  it("완료 승인: 계약 금액 전부, 수수료 0(시험용 값), 지급액은 금액에서 수수료를 뺀 값", () => {
    const { db, c } = running();
    waiting(db, c); E.approveCompletion(db, C1, c, NOW);
    const s = db.settlements.find((x) => x.contractId === c)!;
    expect([s.kind, s.partnerId, s.amount, s.fee, s.payout]).toEqual(["완료", P1, 1000, 0, 1000]);
  });
  it("부분 정산(C-05): 운영자가 정한 비율만큼 지급, 전액 환불(C-06)은 정산 없음, 비율 없는 옛 합의 취소 요청은 정산 없음", () => {
    const a = running(); disputed(a.db, a.c); E.resolveDispute(a.db, OP, a.c, { kind: "부분 정산", ratio: 60 }, NOW);
    const s = a.db.settlements.find((x) => x.contractId === a.c)!;
    expect([s.kind, s.amount, s.payout]).toEqual(["C-05", 1000, 600]);
    const b = running(); disputed(b.db, b.c); E.resolveDispute(b.db, OP, b.c, { kind: "전액 환불" }, NOW);
    expect(b.db.settlements).toHaveLength(a.db.settlements.length - 1);
    // 합의 취소(C-04)는 이제 요청한 비율로 정산한다(아래 "합의 취소 정산" 시험). 옛 요청(ratio 없음)만 정산 없이 취소한다.
    const d = running(); E.requestMutualCancel(d.db, C1, d.c, 60, NOW); delete E.getContract(d.db, d.c).mutualCancel!.ratio; E.respondMutualCancel(d.db, P1, d.c, true, NOW);
    expect(d.db.settlements.some((x) => x.contractId === d.c)).toBe(false);
  });
});

// ---------- 06 리뷰 자격 표 ----------

/** 계약 하나를 6행의 상태로 만든다 */
const SETUPS: [string, (db: Db, c: string) => void, string][] = [
  ["완료", (db, c) => { waiting(db, c); E.approveCompletion(db, C1, c, NOW); }, "write"],
  ["계약 취소 C-04", (db, c) => { E.requestMutualCancel(db, C1, c, 60, NOW); E.respondMutualCancel(db, P1, c, true, NOW); }, "write"],
  ["계약 취소 C-05", (db, c) => { disputed(db, c); E.resolveDispute(db, OP, c, { kind: "부분 정산", ratio: 50 }, NOW); }, "write"],
  ["계약 취소 C-06", (db, c) => { disputed(db, c); E.resolveDispute(db, OP, c, { kind: "전액 환불" }, NOW); }, "write"],
  ["분쟁", (db, c) => disputed(db, c), "TX-H23-19"],
  ["진행 중", () => {}, "none"],
];
describe("06 리뷰 자격 표(표 구동)", () => {
  it.each(SETUPS)("%s", (_n, setup, expected) => {
    const { db, c } = running();
    setup(db, c);
    const st = E.reviewState(db, E.getContract(db, c), C1, NOW);
    if (expected === "write") expect(st).toEqual({ kind: "write" });
    else expect(st).toEqual({ kind: "blocked", copy: expected === "none" ? null : expected });
  });
  it.each(["C-01", "C-02", "C-03", "C-07"] as const)("계약 취소 %s는 리뷰 불허(TX-H23-20)", (type) => {
    const { db, c } = running();
    const k = E.getContract(db, c);
    k.status = "계약 취소"; k.cancelType = type;
    expect(E.reviewState(db, k, C1, NOW)).toEqual({ kind: "blocked", copy: "TX-H23-20" });
    expect(E.reviewable(k)).toBe(false);
  });
  it("리뷰 기한이 지나면 TX-H23-18, 기한 안이면 작성 가능", () => {
    const { db, c } = running();
    waiting(db, c); E.approveCompletion(db, C1, c, NOW);
    const k = E.getContract(db, c);
    expect(E.reviewState(db, k, P1, NOW + TEST_VALUES.reviewDeadlineMs)).toEqual({ kind: "write" });
    expect(E.reviewState(db, k, P1, NOW + TEST_VALUES.reviewDeadlineMs + 1)).toEqual({ kind: "blocked", copy: "TX-H23-18" });
    expect(E.reviewDueAt(k)).toBe(NOW + TEST_VALUES.reviewDeadlineMs);
  });
  it("분쟁 재개(진행 중으로 돌아감)는 리뷰 기한이 시작되지 않는다", () => {
    const { db, c } = running();
    disputed(db, c); E.resolveDispute(db, OP, c, { kind: "재개" }, NOW);
    expect(E.getContract(db, c).endedAt ?? null).toBeNull();
    expect(E.reviewState(db, E.getContract(db, c), C1, NOW)).toEqual({ kind: "blocked", copy: null });
  });
});

describe("리뷰 제출과 공개(06 흐름도)", () => {
  const done = () => { const r = running(); waiting(r.db, r.c); E.approveCompletion(r.db, C1, r.c, NOW); return r; };

  it("한쪽만 제출하면 상대에게 독촉(N-30), 공개하지 않는다", () => {
    const { db, c } = done();
    const n = db.notifications.length;
    E.submitReview(db, C1, c, STARS, NOW);
    expect(events(db, n)).toEqual([`N-30:${P1}`]);
    expect(db.reviews[0].publishedAt).toBeNull();
    expect(E.reviewState(db, E.getContract(db, c), C1, NOW)).toEqual({ kind: "waiting" });
    expect(E.ratingOf(db, P1)).toBeNull();
  });
  it("상대가 이미 제출했으면 양쪽을 동시에 공개하고 서로에게 N-31", () => {
    const { db, c } = done();
    E.submitReview(db, C1, c, STARS, NOW);
    const n = db.notifications.length;
    E.submitReview(db, P1, c, { ...STARS, stars: 3 }, NOW + 1000);
    expect(events(db, n)).toEqual(BOTH("N-31").sort());
    expect(db.reviews.every((r) => r.publishedAt === NOW + 1000)).toBe(true);
    expect(E.ratingOf(db, P1)).toEqual({ avg: 5, count: 1 });
    expect(E.ratingOf(db, C1)).toEqual({ avg: 3, count: 1 });
  });
  it("리뷰 기한이 지나면 한쪽만 제출한 리뷰를 공개한다(N-31). 양쪽 모두 안 썼으면 공개할 것이 없다", () => {
    const a = done();
    E.submitReview(a.db, C1, a.c, STARS, NOW);
    const n = a.db.notifications.length;
    expect(E.applyDeadlines(a.db, NOW + TEST_VALUES.reviewDeadlineMs)).toBe(false);
    expect(E.applyDeadlines(a.db, NOW + TEST_VALUES.reviewDeadlineMs + 1)).toBe(true);
    expect(events(a.db, n)).toEqual([`N-31:${P1}`]);
    expect(a.db.reviews[0].publishedAt).not.toBeNull();
    expect(E.applyDeadlines(a.db, NOW + TEST_VALUES.reviewDeadlineMs + 2)).toBe(false);
    const b = done();
    const m = b.db.notifications.length;
    E.applyDeadlines(b.db, NOW + TEST_VALUES.reviewDeadlineMs + 1);
    expect(b.db.notifications.length).toBe(m);
    expect(b.db.reviews).toHaveLength(0);
  });
  it("입력 검사: 별점과 항목 4개는 1~5, 같은 계약에 두 번 쓸 수 없다, 당사자만, 기한 뒤 불가", () => {
    const { db, c } = done();
    expect(() => E.submitReview(db, C1, c, { ...STARS, stars: 0 }, NOW)).toThrow(/stars/);
    expect(() => E.submitReview(db, C1, c, { ...STARS, items: [5, 5, 5] }, NOW)).toThrow(/stars/);
    expect(() => E.submitReview(db, C1, c, { ...STARS, items: [5, 5, 5, 6] }, NOW)).toThrow(/stars/);
    expect(() => E.submitReview(db, C1, c, { ...STARS, stars: 2.5 }, NOW)).toThrow(/stars/);
    expect(() => E.submitReview(db, P3, c, STARS, NOW)).toThrow(/당사자/);
    expect(() => E.submitReview(db, C1, c, STARS, NOW + TEST_VALUES.reviewDeadlineMs + 1)).toThrow(/리뷰를 쓸 수 없음/);
    E.submitReview(db, C1, c, { ...STARS, text: "  " }, NOW); // 후기는 선택이다
    expect(db.reviews[0].text).toBe("");
    expect(() => E.submitReview(db, C1, c, STARS, NOW)).toThrow(/리뷰를 쓸 수 없음/);
  });
  it("같은 제출 요청을 두 번 보내도 한 번만 처리한다(R-05)", () => {
    const { db, c } = done();
    E.submitReview(db, C1, c, STARS, NOW, "rk");
    E.submitReview(db, C1, c, STARS, NOW, "rk");
    expect(db.reviews).toHaveLength(1);
  });
  it("답글은 리뷰 대상이 공개된 리뷰에 한 번만 쓴다", () => {
    const { db, c } = done();
    E.submitReview(db, C1, c, STARS, NOW);
    const rid = db.reviews[0].id;
    expect(() => E.replyToReview(db, P1, rid, "감사합니다.", NOW)).toThrow(/공개된/);
    E.submitReview(db, P1, c, STARS, NOW);
    expect(() => E.replyToReview(db, C1, rid, "감사합니다.", NOW)).toThrow(/리뷰 대상/);
    expect(() => E.replyToReview(db, P1, rid, "  ", NOW)).toThrow(/text/);
    E.replyToReview(db, P1, rid, "감사합니다.", NOW + 5);
    expect(db.reviews[0].reply).toEqual({ text: "감사합니다.", at: NOW + 5 });
    expect(() => E.replyToReview(db, P1, rid, "또 씁니다.", NOW)).toThrow(/이미/);
  });
  it("신고와 운영자 검토: 위반이면 가리고 평점에서 뺀다, 위반 아님이면 유지한다", () => {
    const { db, c } = done();
    E.submitReview(db, C1, c, STARS, NOW); E.submitReview(db, P1, c, STARS, NOW);
    const rid = db.reviews.find((r) => r.authorId === C1)!.id;
    expect(() => E.reportReview(db, C1, rid)).toThrow(/리뷰 대상/);
    expect(() => E.moderateReview(db, OP, rid, "위반")).toThrow(/신고된/);
    E.reportReview(db, P1, rid);
    expect(() => E.moderateReview(db, P1, rid, "위반")).toThrow(/operator/);
    E.moderateReview(db, OP, rid, "위반 아님");
    expect([db.reviews[0].reported, db.reviews[0].hidden]).toEqual([false, false]);
    E.reportReview(db, P1, rid);
    E.moderateReview(db, OP, rid, "위반");
    expect([db.reviews[0].reported, db.reviews[0].hidden]).toEqual([false, true]);
    expect(E.ratingOf(db, P1)).toBeNull();
    expect(() => E.reportReview(db, P1, rid)).toThrow(/공개된/);
    expect(() => E.replyToReview(db, P1, rid, "답글", NOW)).toThrow(/공개된/);
  });
  it("리뷰 쓰기 버튼 대상: 자격이 있고 기한 안이며 내가 안 쓴 계약", () => {
    const { db, c } = done();
    expect(E.reviewableContract(db, C1, NOW)?.id).toBe(c);
    E.submitReview(db, C1, c, STARS, NOW);
    expect(E.reviewableContract(db, C1, NOW)).toBeNull();
    expect(E.reviewableContract(db, P1, NOW)?.id).toBe(c);
    expect(E.reviewableContract(db, P1, NOW + TEST_VALUES.reviewDeadlineMs + 1)).toBeNull();
  });
  it("알림 도착 화면: N-29, N-30은 리뷰 작성, N-31은 받은 리뷰", () => {
    const { db, c } = done();
    const me = db.accounts.find((a) => a.id === C1)!;
    const mk = (eventId: string) => ({ id: "n", userId: C1, eventId, targetType: "contract" as const, targetId: c, createdAt: NOW, readAt: null });
    expect(destinationOf(db, me, mk("N-29"))).toBe(`/contracts/review/?id=${c}`);
    expect(destinationOf(db, me, mk("N-30"))).toBe(`/contracts/review/?id=${c}`);
    expect(destinationOf(db, me, mk("N-31"))).toBe("/me/reviews/");
  });
});

describe("알림 설정(04 단계 5행, 중요도 규칙)", () => {
  it("기본값: 일반 알림 켜짐, 마케팅은 마케팅 수신 동의를 따른다", () => {
    const db = buildSeed(NOW, "모집 중 0개");
    expect(E.prefsOf(db.accounts.find((a) => a.id === C1))).toEqual({ general: true, marketing: false });
    expect(E.prefsOf(db.accounts.find((a) => a.id === P1))).toEqual({ general: true, marketing: true });
    expect(E.prefsOf(undefined)).toEqual({ general: true, marketing: false });
  });
  it("스위치를 바꾸면 그 값만 바뀐다", () => {
    const db = buildSeed(NOW, "모집 중 0개");
    E.setNotifPref(db, P1, "general", false);
    expect(E.prefsOf(db.accounts.find((a) => a.id === P1))).toEqual({ general: false, marketing: true });
    E.setNotifPref(db, P1, "marketing", false);
    expect(E.prefsOf(db.accounts.find((a) => a.id === P1))).toEqual({ general: false, marketing: false });
  });
  it("마케팅 수신이 꺼져 있으면 추천 알림(N-06)을 알림함에 저장하지 않는다. 일반 알림은 꺼도 저장한다", () => {
    const db = buildSeed(NOW, "모집 중 0개");
    E.setNotifPref(db, P1, "marketing", false);
    E.setNotifPref(db, P1, "general", false);
    const pid = E.saveProjectDraft(db, C1, { title: "추천 시험", category: "웹 개발", workType: "외주", description: "설명", skills: [], fileNames: [], budget: { kind: "none" }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-20" }, NOW);
    E.submitProject(db, C1, pid, NOW, "2026-12-02");
    E.reviewProject(db, OP, pid, "통과", "", NOW);
    expect(db.notifications.some((n) => n.eventId === "N-06" && n.userId === P1)).toBe(false);
    expect(db.notifications.some((n) => n.eventId === "N-06" && n.userId === P3)).toBe(true);
    E.sendMessage(db, C1, `application:${E.submitApplication(db, P1, pid, { proposedAmount: 1, period: "1주", message: "m" }, NOW)}`, "안녕하세요", NOW);
    expect(db.notifications.some((n) => n.eventId === "N-32" && n.userId === P1)).toBe(true);
  });
});

describe("예시 데이터(엔진 명령으로 만든 묶음 5 상태)", () => {
  const db = buildSeed(NOW);
  const byTitle = (t: string) => db.contracts.find((c) => db.projects.find((p) => p.id === c.projectId)!.title === t)!;
  it("만들자마자 기한이 지난 기록이 없다(확인 기한, 리뷰 기한, 서명 기한)", () => {
    expect(E.applyDeadlines(structuredClone(db), NOW)).toBe(false);
  });
  it("완료 승인 대기, 분쟁, 완료, 분쟁 뒤 계약 취소(C-05), 리뷰 기한 안의 완료가 있다", () => {
    expect(byTitle("상세 페이지 배너 디자인").status).toBe("완료 승인 대기");
    expect(byTitle("결제 연동 모듈 개발").dispute?.result).toBeUndefined();
    expect(byTitle("결제 연동 모듈 개발").status).toBe("분쟁");
    expect(byTitle("블로그 썸네일 템플릿 제작").status).toBe("완료");
    const cut = byTitle("예약 알림 메시지 기능 개발");
    expect([cut.status, cut.cancelType, cut.dispute?.result?.kind, cut.dispute?.result?.ratio]).toEqual(["계약 취소", "C-05", "부분 정산", 60]);
    const rev = byTitle("랜딩 페이지 문구 교정");
    expect(E.reviewState(db, rev, C1, NOW)).toEqual({ kind: "write" });
    expect(E.reviewState(db, cut, C1, NOW)).toEqual({ kind: "blocked", copy: "TX-H23-18" });
  });
  it("정산 기록: 완료는 전액, C-05는 60%", () => {
    const pay = (t: string) => db.settlements.find((s) => s.contractId === byTitle(t).id)!;
    expect(pay("블로그 썸네일 템플릿 제작").payout).toBe(400_000);
    expect(pay("예약 알림 메시지 기능 개발").payout).toBe(1_080_000);
  });
  it("양쪽 공개된 리뷰와 답글, 평점", () => {
    expect(db.reviews).toHaveLength(2);
    expect(db.reviews.every((r) => r.publishedAt !== null)).toBe(true);
    expect(db.reviews.some((r) => r.reply)).toBe(true);
    expect(E.ratingOf(db, T.partner2.id)).toEqual({ avg: 5, count: 1 });
  });
});

// ---------- 검수 반영: C-04 합의 비율 정산, 분쟁 재개 복귀 상태 ----------

describe("합의 취소(C-04) 정산: 요청한 비율대로", () => {
  it.each([[0, 0], [60, 600], [100, 1000]])("비율 %i: 정산 기록 지급액 %i", (ratio, payout) => {
    const { db, c } = running();
    E.requestMutualCancel(db, C1, c, ratio, NOW);
    const n = db.notifications.length;
    E.respondMutualCancel(db, P1, c, true, NOW);
    const s = db.settlements.filter((x) => x.contractId === c);
    if (ratio === 0) expect(s).toHaveLength(0);
    else expect(s.map((x) => [x.kind, x.partnerId, x.amount, x.payout])).toEqual([["C-04", P1, 1000, payout]]);
    expect(E.getContract(db, c).cancelType).toBe("C-04");
    expect(events(db, n)).toEqual([...BOTH("N-28"), ...BOTH("N-29")].sort());
  });
  it("비율이 정수 0~100이 아니면 거부하고 요청을 남기지 않는다", () => {
    const { db, c } = running();
    for (const bad of [-1, 101, 50.5, NaN]) expect(() => E.requestMutualCancel(db, C1, c, bad, NOW)).toThrow(/ratio/);
    expect(E.getContract(db, c).mutualCancel ?? null).toBeNull();
  });
  it("거절하면 정산이 없고 요청이 지워진다", () => {
    const { db, c } = running();
    E.requestMutualCancel(db, P1, c, 60, NOW); E.respondMutualCancel(db, C1, c, false, NOW);
    expect(db.settlements.some((x) => x.contractId === c)).toBe(false);
  });
});

describe("분쟁 재개: 접수 때 상태로 돌아간다", () => {
  it("진행 중에서 접수하면 진행 중으로 돌아간다", () => {
    const { db, c } = running();
    disputed(db, c); E.resolveDispute(db, OP, c, { kind: "재개" }, NOW);
    expect(E.getContract(db, c).status).toBe("진행 중");
  });
  it("완료 승인 대기에서 접수하면 완료 승인 대기로 돌아가고 확인 기한은 재개 시각부터 센다", () => {
    const { db, c } = running();
    waiting(db, c); disputed(db, c);
    const resumeAt = NOW + 3 * DAY;
    E.resolveDispute(db, OP, c, { kind: "재개" }, resumeAt);
    expect(E.getContract(db, c).status).toBe("완료 승인 대기");
    expect(E.submittedAtOf(E.getContract(db, c))).toBe(resumeAt);
    // 제출 시각 기준 기한(제출 +7일)이 지나도 재개 시각 기준 기한 전이면 자동 승인하지 않는다
    expect(E.applyDeadlines(db, NOW + TEST_VALUES.confirmDeadlineMs + 1)).toBe(false);
    expect(E.getContract(db, c).status).toBe("완료 승인 대기");
    E.applyDeadlines(db, resumeAt + TEST_VALUES.confirmDeadlineMs + 1);
    expect(E.getContract(db, c).status).toBe("완료");
    expect(E.getContract(db, c).autoApproved).toBe(true);
  });
  it("재개하면 대기 중인 합의 취소 요청을 지운다", () => {
    const { db, c } = running();
    disputed(db, c); E.requestMutualCancel(db, C1, c, 40, NOW);
    E.resolveDispute(db, OP, c, { kind: "재개" }, NOW);
    expect(E.getContract(db, c).mutualCancel).toBeNull();
  });
  it("재개 뒤 다시 제출하면 새 제출 시각부터 센다", () => {
    const { db, c } = running();
    waiting(db, c); disputed(db, c); E.resolveDispute(db, OP, c, { kind: "재개" }, NOW + DAY);
    E.requestRevision(db, C1, c, NOW + 2 * DAY); E.submitDeliverable(db, P1, c, NOTE, NOW + 5 * DAY);
    expect(E.submittedAtOf(E.getContract(db, c))).toBe(NOW + 5 * DAY);
  });
});

describe("결정 K8, K9 (2026-12-02)", () => {
  const notes = (db: Db, ev: string) => db.notifications.filter((n) => n.eventId === ev).map((n) => n.userId);

  it("K8: 합의 취소 요청은 상대 당사자에게만 N-38을 보내고, 도착 화면은 프로젝트 진행 화면이다", () => {
    const { db, c } = running();
    E.requestMutualCancel(db, C1, c, 60, NOW);
    expect(notes(db, "N-38")).toEqual([P1]);
    const n = db.notifications.find((x) => x.eventId === "N-38")!;
    expect(destinationOf(db, db.accounts.find((a) => a.id === P1)!, n)).toBe(`/contracts/progress/?id=${c}`);
    // 같은 사람이 다시 요청하면 알림을 또 보내지 않는다
    E.requestMutualCancel(db, C1, c, 60, NOW);
    expect(notes(db, "N-38")).toEqual([P1]);
  });

  it("K8: 파트너가 요청하면 클라이언트가 N-38을 받는다", () => {
    const { db, c } = running();
    E.requestMutualCancel(db, P1, c, 30, NOW);
    expect(notes(db, "N-38")).toEqual([C1]);
  });

  it("K9: 확인 기한은 제출 시각 + 7일, 리뷰 기한은 끝난 시각 + 14일이다", () => {
    expect(TEST_VALUES.confirmDeadlineMs).toBe(7 * 24 * 60 * 60 * 1000);
    expect(TEST_VALUES.reviewDeadlineMs).toBe(14 * 24 * 60 * 60 * 1000);
    const { db, c } = running();
    expect(E.confirmDueAt(E.getContract(db, c))).toBeUndefined();
    E.submitDeliverable(db, P1, c, { note: "결과물", fileNames: [] }, NOW);
    expect(E.confirmDueAt(E.getContract(db, c))).toBe(NOW + TEST_VALUES.confirmDeadlineMs);
  });
});
