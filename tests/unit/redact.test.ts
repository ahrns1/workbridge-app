import { describe, expect, it } from "vitest";
import { redact } from "@/domain/redact";
import type { Db } from "@/domain/types";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";

// 설계 09 문서 9절 "redact 시험": 역할 4종 × 남의 계약, 남의 대화, 메일 → 남의 기록 0건.
const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const seed = (): Db => buildSeed(NOW, "기본");
const party = (db: Db, thread: string, id: string) => {
  const [kind, key] = thread.split(":");
  if (kind === "contract") { const c = db.contracts.find((x) => x.id === key)!; return c.clientId === id || c.partnerId === id; }
  const a = db.applications.find((x) => x.id === key)!;
  return a.partnerId === id || db.projects.find((p) => p.id === a.projectId)!.clientId === id;
};

/** 로그인한 일반 계정이 받은 Db에 남의 기록이 없는지 */
function expectOnlyMine(full: Db, view: Db, me: string) {
  expect(view.contracts.every((c) => c.clientId === me || c.partnerId === me)).toBe(true);
  expect(view.messages.every((m) => party(full, m.thread, me))).toBe(true);
  expect(view.notifications.every((n) => n.userId === me)).toBe(true);
  expect(view.favorites.every((f) => f.partnerId === me)).toBe(true);
  expect(view.accounts.filter((a) => a.id !== me).every((a) => a.email === "" && !a.consent && !a.notifPrefs)).toBe(true);
  expect(view.accounts.find((a) => a.id === me)!.email).not.toBe("");
  expect(view.reviews.every((r) => r.authorId === me || r.publishedAt != null)).toBe(true);
  const cids = new Set(view.contracts.map((c) => c.id));
  expect(view.payments.every((p) => cids.has(p.contractId))).toBe(true);
  expect(view.settlements.every((s) => cids.has(s.contractId))).toBe(true);
  expect(view.applications.every((a) => a.partnerId === me || full.projects.find((p) => p.id === a.projectId)!.clientId === me)).toBe(true);
  expect(view.mails).toEqual([]);
  expect(view.requestKeys).toEqual({});
}

describe("읽기 거르기(설계 09 4절)", () => {
  it("시드에 계약, 대화, 알림, 메일이 있다(시험 전제)", () => {
    const db = seed();
    expect(db.contracts.length).toBeGreaterThan(1);
    expect(db.messages.length).toBeGreaterThan(0);
    expect(new Set(db.notifications.map((n) => n.userId)).size).toBeGreaterThan(1);
  });

  it.each([["클라이언트", T.client1.id], ["파트너", T.partner1.id], ["다른 파트너", T.partner3.id], ["다른 클라이언트", T.client2.id]])(
    "%s: 남의 계약, 대화, 알림, 메일 0건", (_n, me) => {
      const full = seed();
      full.mails.push({ id: "m1", to: "x@test.workbridge", kind: "인증 메일", token: "t", createdAt: NOW, expiresAt: NOW + 1 });
      const view = redact(full, me);
      expectOnlyMine(full, view, me);
      // 당사자인 계약은 빠지지 않는다
      expect(view.contracts.length).toBe(full.contracts.filter((c) => c.clientId === me || c.partnerId === me).length);
    });

  it("손님: 공개 프로젝트만, 계약과 대화와 알림 0건, 메일 주소 0건", () => {
    const full = seed();
    const view = redact(full, null);
    expect(view.contracts).toEqual([]);
    expect(view.messages).toEqual([]);
    expect(view.notifications).toEqual([]);
    expect(view.applications).toEqual([]);
    expect(view.accounts.every((a) => a.email === "")).toBe(true);
    expect(view.projects.every((p) => !["임시 저장", "검수 중", "보완 요청", "반려", "프로젝트 취소"].includes(p.status))).toBe(true);
    expect(view.projects.some((p) => p.status === "모집 중")).toBe(true);
    expect(view.accounts.some((a) => a.role === "operator")).toBe(false);
  });

  it("운영자: 전부 본다", () => {
    const full = seed();
    expect(redact(full, T.operator.id)).toEqual(full);
  });

  it("공개 전 리뷰는 쓴 사람만 본다", () => {
    const full = seed();
    const c = full.contracts[0];
    full.reviews.push({ id: "r-x", contractId: c.id, authorId: c.clientId, targetId: c.partnerId, stars: 5, items: [5, 5, 5, 5], text: "비공개", createdAt: NOW, publishedAt: null, reported: false, hidden: false });
    expect(redact(full, c.clientId).reviews.some((r) => r.id === "r-x")).toBe(true);
    expect(redact(full, c.partnerId).reviews.some((r) => r.id === "r-x")).toBe(false);
    expect(redact(full, null).reviews.some((r) => r.id === "r-x")).toBe(false);
  });

  it("시험 도구가 켜져 있으면 메일함을 보낸다, 원본은 바꾸지 않는다", () => {
    const full = seed();
    full.mails.push({ id: "m1", to: "x@test.workbridge", kind: "인증 메일", token: "t", createdAt: NOW, expiresAt: NOW + 1 });
    const before = structuredClone(full);
    expect(redact(full, null, { testTools: true }).mails).toHaveLength(full.mails.length);
    expect(full).toEqual(before);
  });

  it("요청 키는 운영자에게만, 서버판 메일함도 운영자에게만(남의 명령 결과 노출 차단)", () => {
    const full = seed();
    full.requestKeys["exec:u-x:k"] = JSON.stringify("남의 결과");
    full.mails.push({ id: "m1", to: "x@test.workbridge", kind: "인증 메일", token: "t", createdAt: NOW, expiresAt: NOW + 1 });
    for (const v of [null, T.client1.id, T.partner1.id]) {
      expect(redact(full, v, { testTools: true }).requestKeys).toEqual({});
      expect(redact(full, v, { testTools: true, server: true }).mails).toEqual([]);
    }
    expect(redact(full, T.operator.id, { testTools: true, server: true }).requestKeys).toEqual(full.requestKeys);
  });
});
