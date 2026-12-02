// 화면 표시와 목록 처리 함수(순수 함수). 묶음 1: HOME 모집 카드, 프로젝트 찾기, 프로젝트 상세.
// 글 모양의 정본: 하이파이 모델(screens.yaml)과 landing.yaml. 이 파일은 값을 자리표시에 채우는 방법만 정한다.

import type { Account, Budget, Project } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/** 자리표시 채우기: 글의 대괄호 자리([금액], [N] 등)를 앞에서부터 values로 바꾼다. 남은 자리는 그대로 둔다. */
export function fill(text: string, ...values: (string | number)[]): string {
  let i = 0;
  return text.replace(/\[[^\]]*\]/g, (m) => (i < values.length ? String(values[i++]) : m));
}

/** 자리표시만 지운 글. 예: "모집 마감 [D-N]" -> "모집 마감" */
export function stripSlots(text: string): string {
  return text.replace(/\s*\[[^\]]*\]\s*/g, " ").trim();
}

/** 첫 자리표시 앞의 이름과 나머지로 나눈다. 예: "지원자 [N]명" -> ["지원자", "[N]명"] */
export function splitLabel(text: string): [string, string] {
  const i = text.indexOf("[");
  return i < 0 ? [text, ""] : [text.slice(0, i).trim(), text.slice(i)];
}

/** 개인정보 가리기(00 R-04): 이름 첫 글자 뒤를 별표 2개로 가린다. 하이파이 자리표시 "[이름 가림 김**]" */
export function maskName(name: string): string {
  const s = name.trim();
  return s ? `${Array.from(s)[0]}**` : "";
}

/** 숫자를 천 단위 쉼표로. 원 단위 글자는 모델 글("[금액]원")이 붙인다. */
export const num = (n: number) => n.toLocaleString("ko-KR");

/**
 * 예산 글. 값이 없으면 null을 돌려준다(화면이 O-15 "예산 협의"를 쓴다).
 * 범위는 "최소~최대" 형식이다(02 문서 3단계: 고정 금액 또는 범위).
 */
export function budgetValue(b: Budget): string | null {
  if (b.kind === "fixed" && b.min != null) return num(b.min);
  if (b.kind === "range" && b.min != null && b.max != null) return `${num(b.min)}~${num(b.max)}`;
  return null;
}

/** 예산 비교용 대표값(정렬과 필터). 범위는 최솟값, 값이 없으면 null */
export function budgetBase(b: Budget): number | null {
  return b.kind === "none" || b.min == null ? null : b.min;
}

/** 모집 마감일까지 남은 날(오늘 기준). 마감일 당일은 0 */
export function daysLeft(deadline: string, today: string): number {
  const d = Date.parse(`${deadline}T00:00:00`);
  const t = Date.parse(`${today}T00:00:00`);
  return Math.round((d - t) / DAY);
}

/** "[D-N]" 자리에 넣을 글 */
export const dday = (deadline: string, today: string) => `D-${Math.max(0, daysLeft(deadline, today))}`;

/** 등록일 YYYY-MM-DD */
export function ymd(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ---------- 프로젝트 찾기(H-02) ----------

export type Sort = "추천순" | "최신 등록순" | "모집 마감일순";

/** 예산 필터 구간. 하이파이 모델에 선택지가 없어 개발 단계에서 정한 값이다(묶음 1 보고의 확인 항목). */
export const BUDGET_RANGES = [
  { id: "lt100", label: "100만 원 미만", test: (v: number | null) => v != null && v < 1_000_000 },
  { id: "100to300", label: "100만~300만 원", test: (v: number | null) => v != null && v >= 1_000_000 && v < 3_000_000 },
  { id: "ge300", label: "300만 원 이상", test: (v: number | null) => v != null && v >= 3_000_000 },
  { id: "none", label: "예산 협의", test: (v: number | null) => v == null },
] as const;
export type BudgetRangeId = (typeof BUDGET_RANGES)[number]["id"];

export interface SearchQuery {
  q: string;
  category: string;
  budget: BudgetRangeId | "";
  period: string;
  workMode: string;
  sort: Sort;
}
export const EMPTY_QUERY: SearchQuery = { q: "", category: "", budget: "", period: "", workMode: "", sort: "추천순" };

/** 추천 점수(03 단계 1): 프로필 분야가 같으면 2점, 겹치는 기술마다 1점 */
export function recommendScore(p: Project, me: Account | null): number {
  if (!me) return 0;
  const cat = p.category && p.category === me.profile.category ? 2 : 0;
  const skills = p.skills.filter((s) => me.profile.skills.includes(s)).length;
  return cat + skills;
}

/** 모집 중 프로젝트만 거르고 검색어, 필터, 정렬을 적용한다(03 단계 1: 목록에는 모집 중만). */
export function searchProjects(projects: Project[], query: SearchQuery, me: Account | null): Project[] {
  const q = query.q.trim().toLowerCase();
  const range = BUDGET_RANGES.find((r) => r.id === query.budget);
  const list = projects.filter((p) => {
    if (p.status !== "모집 중") return false;
    if (q && ![p.title, p.category, ...p.skills].some((s) => s.toLowerCase().includes(q))) return false;
    if (query.category && p.category !== query.category) return false;
    if (range && !range.test(budgetBase(p.budget))) return false;
    if (query.period && p.period !== query.period) return false;
    if (query.workMode && p.workMode !== query.workMode) return false;
    return true;
  });
  const byNew = (a: Project, b: Project) => b.createdAt - a.createdAt;
  if (query.sort === "최신 등록순") return list.sort(byNew);
  if (query.sort === "모집 마감일순") return list.sort((a, b) => a.recruitDeadline.localeCompare(b.recruitDeadline) || byNew(a, b));
  return list.sort((a, b) => recommendScore(b, me) - recommendScore(a, me) || byNew(a, b));
}

/** 필터 선택지: 모집 중 프로젝트에 실제로 있는 값만 보인다(값을 지어내지 않는다). */
export function filterOptions(projects: Project[]) {
  const open = projects.filter((p) => p.status === "모집 중");
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
  return { category: uniq(open.map((p) => p.category)), period: uniq(open.map((p) => p.period)), workMode: uniq(open.map((p) => p.workMode)) };
}

/** HOME L-06: 모집 중 프로젝트 최대 3개(최신 등록순. landing.yaml에 정렬 규칙이 없어 최신 등록순으로 둔다) */
export function homeProjects(projects: Project[]): Project[] {
  return projects.filter((p) => p.status === "모집 중").sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
}

/** 프로젝트 상세 S6: 같은 분야 모집 중 프로젝트 최대 3개(자기 자신 제외) */
export function sameCategoryOpen(projects: Project[], p: Project): Project[] {
  return projects.filter((x) => x.id !== p.id && x.status === "모집 중" && x.category === p.category).sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
}

/** 공개 상태: 등록 검수를 통과한 뒤의 상태. 임시 저장, 검수 중, 보완 요청, 반려는 그 클라이언트만 본다. */
export const isPublic = (p: Project) => !["임시 저장", "검수 중", "보완 요청", "반려"].includes(p.status);

/**
 * 분야 선택지. 모델에 분야 목록이 없어 예시 데이터의 분야와 "기타"를 쓴다(확인 항목 B2-3).
 * 가입의 파트너 분야(묶음 2)와 프로젝트 등록(묶음 3)이 같이 쓴다.
 */
export const CATEGORIES = ["웹 개발", "디자인", "영상", "기타"] as const;
