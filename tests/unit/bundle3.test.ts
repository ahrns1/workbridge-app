// 묶음 3 시험: 모집 중 수정(N-05), 관심 저장과 해제, 파일 검사, 지원 메시지 길이, 이어 쓰기 찾기, 입력 변환, 내 프로젝트와 내 지원 목록.
import { describe, expect, it } from "vitest";
import { buildSeed, TEST_ACCOUNTS as T } from "@/data/seed";
import * as D from "@/domain/display";
import * as E from "@/domain/engine";
import { TEST_VALUES } from "@/domain/testValues";
import type { Db } from "@/domain/types";

const NOW = new Date("2026-12-02T10:00:00+09:00").getTime();
const C1 = T.client1.id, C2 = T.client2.id, P1 = T.partner1.id, P2 = T.partner2.id;
const db0 = () => buildSeed(NOW);
const inputOf = (db: Db, id: string): E.ProjectInput => {
  const p = E.getProject(db, id);
  return { title: p.title, category: p.category, workType: p.workType, description: p.description, skills: p.skills, fileNames: p.fileNames, budget: p.budget, period: p.period, workMode: p.workMode, recruitDeadline: p.recruitDeadline };
};
const idOf = (db: Db, title: string) => db.projects.find((p) => p.title === title)!.id;
const N05 = (db: Db) => db.notifications.filter((n) => n.eventId === "N-05").map((n) => n.userId).sort();

describe("모집 중 프로젝트 수정(02 예외 공개 뒤 수정)", () => {
  const T1 = "쇼핑몰 상품 상세 페이지 개편"; // 지원자 2명(P1, P3)
  const T0 = "모바일 앱 첫 화면 디자인"; // 지원자 0명
  it("지원자가 있고 예산이 바뀌면 지원자에게 N-05", () => {
    const db = db0(), id = idOf(db, T1);
    E.editOpenProject(db, C1, id, { ...inputOf(db, id), budget: { kind: "fixed", min: 2_000_000 } }, NOW);
    expect(E.getProject(db, id).budget.min).toBe(2_000_000);
    expect(N05(db)).toEqual([P1, T.partner3.id].sort());
  });
  it("지원자가 있고 기간이 바뀌면 N-05", () => {
    const db = db0(), id = idOf(db, T1);
    E.editOpenProject(db, C1, id, { ...inputOf(db, id), period: "6주" }, NOW);
    expect(N05(db).length).toBe(2);
  });
  it("핵심 조건이 아닌 항목만 바뀌면 알리지 않는다", () => {
    const db = db0(), id = idOf(db, T1);
    E.editOpenProject(db, C1, id, { ...inputOf(db, id), description: "바뀐 설명", title: "바뀐 제목" }, NOW);
    expect(E.getProject(db, id).title).toBe("바뀐 제목");
    expect(N05(db)).toEqual([]);
  });
  it("지원자가 없으면 핵심 조건을 바꿔도 알림이 없다", () => {
    const db = db0(), id = idOf(db, T0);
    E.editOpenProject(db, C1, id, { ...inputOf(db, id), period: "9주" }, NOW);
    expect(N05(db)).toEqual([]);
  });
  it("모집 중이 아니거나 남의 프로젝트이거나 입력이 틀리면 거부한다", () => {
    const db = db0(), id = idOf(db, T1), closed = idOf(db, "설문 결과 데이터 시각화");
    // 시험 기대 수정: 모집 마감 프로젝트의 주인은 C2다(예시 데이터)
    expect(() => E.editOpenProject(db, C2, closed, inputOf(db, closed), NOW)).toThrow(/할 수 없음/);
    expect(() => E.editOpenProject(db, C2, id, inputOf(db, id), NOW)).toThrow(/클라이언트가 아님/);
    expect(() => E.editOpenProject(db, C1, id, { ...inputOf(db, id), recruitDeadline: "2026-12-01" }, NOW)).toThrow(/recruitDeadline/);
  });
});

describe("관심 프로젝트 저장과 해제", () => {
  it("저장, 같은 저장은 그대로, 해제, 없는 것을 해제해도 그대로", () => {
    const db = db0(), id = idOf(db, "예약 관리 대시보드 개발");
    E.setFavorite(db, P2, id, true);
    E.setFavorite(db, P2, id, true);
    expect(db.favorites.filter((f) => f.partnerId === P2).length).toBe(1);
    E.setFavorite(db, P2, id, false);
    E.setFavorite(db, P2, id, false);
    expect(db.favorites.filter((f) => f.partnerId === P2).length).toBe(0);
  });
  it("파트너만 저장한다", () => {
    const db = db0();
    expect(() => E.setFavorite(db, C1, idOf(db, "예약 관리 대시보드 개발"), true)).toThrow(/역할이 아님/);
  });
});

describe("파일과 지원 메시지 검사", () => {
  it("허용 형식과 크기", () => {
    expect(E.validateUpload("a.PDF", 100)).toBeNull();
    expect(E.validateUpload("a.exe", 100)).toBe("형식");
    expect(E.validateUpload("noext", 100)).toBe("형식");
    expect(E.validateUpload("a.png", TEST_VALUES.fileMaxBytes + 1)).toBe("크기");
  });
  it("지원 메시지는 최대 글자 수를 넘지 못한다", () => {
    expect(E.validateApplication({ period: "2주", message: "가".repeat(TEST_VALUES.messageMaxChars) })).toEqual([]);
    expect(E.validateApplication({ period: "2주", message: "가".repeat(TEST_VALUES.messageMaxChars + 1) })).toEqual(["message"]);
  });
  it("이어 쓰기 대상은 가장 최근 임시 저장", () => {
    const db = db0();
    expect(E.latestProjectDraft(db, C1)?.title).toBe("회사 소개서 PDF 디자인");
    expect(E.latestProjectDraft(db, C2)).toBeNull();
  });
});

describe("등록 입력 변환", () => {
  it("금액과 기술 글", () => {
    expect(D.parseMoney("1,500원")).toBe(1500);
    expect(D.parseMoney("")).toBeNull();
    expect(D.parseSkills("React, ,React\nNode")).toEqual(["React", "Node"]);
  });
  it("예산: 비면 협의, 범위는 둘 다 있고 최소가 최대 이하", () => {
    expect(D.budgetOf({ budgetKind: "fixed", budgetMin: "", budgetMax: "" })).toEqual({ kind: "none" });
    expect(D.budgetOf({ budgetKind: "fixed", budgetMin: "100", budgetMax: "" })).toEqual({ kind: "fixed", min: 100 });
    expect(D.budgetOf({ budgetKind: "range", budgetMin: "", budgetMax: "" })).toEqual({ kind: "none" });
    expect(D.budgetOf({ budgetKind: "range", budgetMin: "100", budgetMax: "200" })).toEqual({ kind: "range", min: 100, max: 200 });
    expect(D.budgetOf({ budgetKind: "range", budgetMin: "300", budgetMax: "200" })).toBeNull();
    expect(D.budgetOf({ budgetKind: "range", budgetMin: "100", budgetMax: "" })).toBeNull();
  });
  it("프로젝트와 입력칸은 서로 바꿀 수 있다", () => {
    const db = db0();
    const p = E.getProject(db, idOf(db, "예약 관리 대시보드 개발"));
    const f = D.formOf(p);
    expect(f.budgetKind).toBe("range");
    const i = D.inputOf(f);
    expect(i.budget).toEqual(p.budget);
    expect(i.skills).toEqual(p.skills);
    expect(D.formTouched(D.EMPTY_FORM)).toBe(false);
    expect(D.formTouched({ ...D.EMPTY_FORM, period: "1주" })).toBe(true);
    expect(D.formOf({ ...p, budget: { kind: "none" } }).budgetMin).toBe("");
  });
});

describe("내 프로젝트, 관심 프로젝트, 내 지원 현황 목록", () => {
  it("내 프로젝트는 내 것만, 상태로 거른다", () => {
    const db = db0();
    expect(D.myProjects(db.projects, C1, "").every((p) => p.clientId === C1)).toBe(true);
    expect(D.myProjects(db.projects, C1, "검수 중").map((p) => p.title)).toEqual(["고객 문의 챗봇 기획"]);
    expect(D.myProjects(db.projects, C2, "반려").length).toBe(1);
  });
  it("관심 프로젝트는 최근 저장이 위, 없는 프로젝트는 뺀다", () => {
    const db = db0();
    const list = D.favoriteProjects(db.projects, db.favorites, P1);
    expect(list.length).toBe(2);
    db.favorites.push({ partnerId: P1, projectId: "없음" });
    expect(D.favoriteProjects(db.projects, db.favorites, P1).length).toBe(2);
  });
  it("내 지원 현황은 내 것만, 상태로 거른다", () => {
    const db = db0();
    expect(D.myApplications(db, P1, "").every((r) => r.application.partnerId === P1)).toBe(true);
    expect(D.myApplications(db, P2, "임시 저장").length).toBe(1);
    expect(D.myApplications(db, P1, "임시 저장").length).toBe(0);
  });
});
