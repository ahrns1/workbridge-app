// 묶음 1 표시 함수 시험: 자리표시 채우기, 이름 가리기, 예산 글, 남은 날, 검색과 필터와 정렬, HOME 카드, 같은 분야, 공개 판정, 역할 버튼 도착.
import { describe, expect, it } from "vitest";
import { afterLogin, afterSignup, ctaHref, parseNext } from "@/app/routes";
import { buildSeed, TEST_ACCOUNTS } from "@/data/seed";
import * as D from "@/domain/display";
import type { Account, Project } from "@/domain/types";

const NOW = Date.parse("2026-12-02T09:00:00+09:00");
const db = buildSeed(NOW);
const acc = (k: keyof typeof TEST_ACCOUNTS): Account => db.accounts.find((a) => a.id === TEST_ACCOUNTS[k].id)!;

describe("글 채우기", () => {
  it("자리표시를 앞에서부터 채우고 남은 자리는 둔다", () => {
    expect(D.fill("모집 중 프로젝트 [개수]개", 5)).toBe("모집 중 프로젝트 5개");
    expect(D.fill("[a] [b]", 1)).toBe("1 [b]");
  });
  it("이름과 자리표시를 나눈다", () => {
    expect(D.splitLabel("지원자 [N]명")).toEqual(["지원자", "[N]명"]);
    expect(D.splitLabel("이용 방법")).toEqual(["이용 방법", ""]);
    expect(D.stripSlots("모집 마감 [D-N]")).toBe("모집 마감");
  });
  it("이름을 첫 글자 뒤로 가린다(R-04)", () => {
    expect(D.maskName("한서진")).toBe("한**");
    expect(D.maskName("  ")).toBe("");
  });
});

describe("값 글", () => {
  it("예산: 고정, 범위, 없음", () => {
    expect(D.budgetValue({ kind: "fixed", min: 1_500_000 })).toBe("1,500,000");
    expect(D.budgetValue({ kind: "range", min: 1_000_000, max: 2_000_000 })).toBe("1,000,000~2,000,000");
    expect(D.budgetValue({ kind: "none" })).toBeNull();
    expect(D.budgetValue({ kind: "range", min: 1 })).toBeNull();
    expect(D.budgetBase({ kind: "range", min: 1_000_000, max: 2_000_000 })).toBe(1_000_000);
    expect(D.budgetBase({ kind: "none" })).toBeNull();
  });
  it("남은 날: 당일 0, 지나면 D-0으로 멈춘다", () => {
    expect(D.daysLeft("2026-12-12", "2026-12-02")).toBe(10);
    expect(D.dday("2026-12-02", "2026-12-02")).toBe("D-0");
    expect(D.dday("2026-12-01", "2026-12-02")).toBe("D-0");
    expect(D.ymd(NOW)).toBe("2026-12-02");
  });
});

describe("프로젝트 찾기", () => {
  const all = db.projects;
  const q = (patch: Partial<D.SearchQuery>) => D.searchProjects(all, { ...D.EMPTY_QUERY, ...patch }, acc("partner1"));

  it("모집 중만 보인다", () => {
    const r = q({});
    expect(r.length).toBe(5);
    expect(r.every((p) => p.status === "모집 중")).toBe(true);
  });
  it("검색어는 제목, 분야, 기술을 본다. 대소문자를 가리지 않는다", () => {
    expect(q({ q: "대시보드" }).map((p) => p.title)).toEqual(["예약 관리 대시보드 개발"]);
    expect(q({ q: "figma" }).every((p) => p.category === "디자인")).toBe(true);
    expect(q({ q: "영상" }).length).toBe(1);
    expect(q({ q: "맞는 프로젝트가 없는 검색어" })).toEqual([]);
  });
  it("필터: 분야, 예산 구간, 기간, 근무 방식", () => {
    expect(q({ category: "디자인" }).length).toBe(1);
    expect(q({ budget: "100to300" }).map((p) => p.title)).toEqual(["쇼핑몰 상품 상세 페이지 개편"]);
    expect(q({ budget: "lt100" }).length).toBe(2);
    expect(q({ budget: "none" }).map((p) => p.title)).toEqual(["브랜드 소개 랜딩 페이지 제작"]);
    expect(q({ budget: "ge300" }).map((p) => p.title)).toEqual(["예약 관리 대시보드 개발"]);
    expect(q({ period: "4주" }).length).toBe(1);
    expect(q({ period: "6주" }).length).toBe(0);
    expect(q({ workMode: "원격" }).length).toBe(4);
    expect(q({ workMode: "상주" }).length).toBe(1);
    expect(q({ category: "웹 개발", workMode: "원격" }).length).toBe(2);
  });
  it("예산 구간 경계", () => {
    const at = (v: number | null) => D.BUDGET_RANGES.filter((r) => r.test(v)).map((r) => r.id);
    expect(at(999_999)).toEqual(["lt100"]);
    expect(at(1_000_000)).toEqual(["100to300"]);
    expect(at(3_000_000)).toEqual(["ge300"]);
    expect(at(null)).toEqual(["none"]);
  });
  it("정렬: 추천순은 분야와 기술이 맞는 것이 위, 최신 등록순, 모집 마감일순", () => {
    const rec = q({ sort: "추천순" });
    const me = acc("partner1"); // 웹 개발, React, TypeScript
    expect(D.recommendScore(rec[0], me)).toBeGreaterThanOrEqual(D.recommendScore(rec[rec.length - 1], me));
    expect(D.recommendScore(rec[0], null)).toBe(0);
    const byNew = q({ sort: "최신 등록순" });
    for (let i = 1; i < byNew.length; i++) expect(byNew[i - 1].createdAt).toBeGreaterThanOrEqual(byNew[i].createdAt);
    // 웹 개발, React, TypeScript가 모두 맞는 3개(분야 2점과 기술 2개, 점수 4)가 위, 같은 점수는 최신 등록순
    expect(rec.slice(0, 3).map((p) => D.recommendScore(p, me))).toEqual([4, 4, 4]);
    expect(rec[0].title).toBe("브랜드 소개 랜딩 페이지 제작");
    const byDeadline = q({ sort: "모집 마감일순" });
    expect(byDeadline[0].title).toBe("사내 교육 영상 자막 편집");
    for (let i = 1; i < byDeadline.length; i++) expect(byDeadline[i - 1].recruitDeadline <= byDeadline[i].recruitDeadline).toBe(true);
  });
  it("필터 선택지는 모집 중 프로젝트에 있는 값만", () => {
    const o = D.filterOptions(all);
    expect(o.category).toEqual(["디자인", "영상", "웹 개발"]);
    expect(o.period).toEqual(["1주", "2주", "3주", "4주", "8주"]);
    expect(o.workMode).toEqual(["상주", "원격"]);
  });
});

describe("HOME과 상세 목록", () => {
  it("HOME 카드는 모집 중 최대 3개, 최신 등록순", () => {
    const h = D.homeProjects(db.projects);
    expect(h.length).toBe(3);
    expect(h[0].createdAt).toBeGreaterThanOrEqual(h[2].createdAt);
    expect(D.homeProjects(buildSeed(NOW, "모집 중 0개").projects)).toEqual([]);
    expect(D.homeProjects(buildSeed(NOW, "모집 중 1개").projects).length).toBe(1);
  });
  it("같은 분야 모집 중은 자기 자신을 빼고 최대 3개", () => {
    const closed = db.projects.find((p) => p.title === "설문 결과 데이터 시각화")!;
    const s = D.sameCategoryOpen(db.projects, closed);
    expect(s.length).toBe(3);
    expect(s.every((p) => p.category === "웹 개발" && p.status === "모집 중" && p.id !== closed.id)).toBe(true);
  });
  it("공개 판정: 검수 전 상태는 비공개", () => {
    const st = (status: Project["status"]) => D.isPublic({ ...db.projects[0], status });
    expect(["임시 저장", "검수 중", "보완 요청", "반려"].map((s) => st(s as Project["status"]))).toEqual([false, false, false, false]);
    expect(["모집 중", "모집 마감", "계약 중", "진행 중", "완료", "프로젝트 취소", "무지원 종료"].every((s) => st(s as Project["status"]))).toBe(true);
  });
});

describe("역할 버튼 도착(landing.yaml F-01, F-02, F-05)", () => {
  it("비회원은 로그인 유도 화면에 버튼 ID를 넘긴다", () => {
    expect(ctaHref("B-01", null)).toBe("/login-required/?next=B-01");
    expect(ctaHref("B-03", null)).toBe("/login-required/?next=B-03");
  });
  it("역할이 맞으면 그 화면, 아니면 HOME 안내 띠", () => {
    expect(ctaHref("B-01", acc("client1"))).toBe("/projects/new/?step=1");
    expect(ctaHref("B-01", acc("partner1"))).toBe("/?notice=K-01");
    expect(ctaHref("B-02", acc("partner1"))).toBe("/projects/");
    expect(ctaHref("B-02", acc("client1"))).toBe("/?notice=K-02");
    expect(ctaHref("B-03", acc("client1"))).toBe("/?notice=K-02");
  });
});

describe("복귀 의도(O-07 허용 목록)", () => {
  it("버튼 ID와 프로젝트 ID만 받는다", () => {
    expect(parseNext("B-02")).toEqual({ cta: "B-02" });
    expect(parseNext("p-12")).toEqual({ project: "p-12" });
    for (const bad of ["p-a\n", "p-", "B-04", "b-01", "//x", "p-a/b", "https://example.com", "", null, undefined]) expect(parseNext(bad)).toBeNull();
  });
  it("로그인 뒤: 복귀 의도의 화면, 없으면 HOME", () => {
    expect(afterLogin(null, acc("partner1"))).toBe("/");
    expect(afterLogin("B-02", acc("partner1"))).toBe("/projects/");
    expect(afterLogin("B-02", acc("client1"))).toBe("/?notice=K-02");
    expect(afterLogin("p-3", acc("client1"))).toBe("/projects/view/?id=p-3");
    expect(afterLogin("javascript:alert(1)", acc("client1"))).toBe("/");
  });
  it("가입 뒤: 역할이 원래 행동에 맞으면 원래 화면, 아니면 가입 완료(01 예외 8행)", () => {
    expect(afterSignup(null, acc("client1"))).toBe("/signup/done/");
    expect(afterSignup("B-01", acc("client1"))).toBe("/projects/new/?step=1");
    expect(afterSignup("B-01", acc("partner1"))).toBe("/signup/done/");
    expect(afterSignup("B-03", acc("partner1"))).toBe("/projects/");
    expect(afterSignup("p-3", acc("partner1"))).toBe("/projects/view/?id=p-3");
    expect(afterSignup("p-3", acc("client1"))).toBe("/signup/done/");
  });
});
