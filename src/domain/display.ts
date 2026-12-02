// 화면 표시와 목록 처리 함수(순수 함수). 묶음 1: HOME 모집 카드, 프로젝트 찾기, 프로젝트 상세.
// 글 모양의 정본: 하이파이 모델(screens.yaml)과 landing.yaml. 이 파일은 값을 자리표시에 채우는 방법만 정한다.

import type { Account, Application, Budget, Project } from "./types";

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

// ---------- 묶음 3: 프로젝트 등록 입력, 내 프로젝트, 관심 프로젝트, 내 지원 현황 ----------

/** 근무 방식 선택지. 모델에 목록이 없어 예시 데이터의 값에 "혼합"을 더했다(확인 항목 B3-3). */
export const WORK_MODES = ["원격", "상주", "혼합"] as const;

/** 금액 입력 글에서 숫자만 뽑는다. 숫자가 없으면 null */
export function parseMoney(text: string): number | null {
  const d = text.replace(/\D/g, "");
  return d ? Number(d) : null;
}

/** 필요 기술 입력 글(쉼표로 나눈다, 확인 항목 B3-6)을 목록으로. 빈 칸과 같은 값은 뺀다. */
export function parseSkills(text: string): string[] {
  return [...new Set(text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];
}

/** 프로젝트 등록 입력칸의 글 상태 */
export interface ProjectForm {
  title: string; category: string; workType: "외주" | "상주" | ""; description: string; skillsText: string; fileNames: string[];
  budgetKind: "fixed" | "range"; budgetMin: string; budgetMax: string; period: string; workMode: string; recruitDeadline: string;
}

export const EMPTY_FORM: ProjectForm = {
  title: "", category: "", workType: "", description: "", skillsText: "", fileNames: [],
  budgetKind: "fixed", budgetMin: "", budgetMax: "", period: "", workMode: "", recruitDeadline: "",
};

export function formOf(p: Project): ProjectForm {
  return {
    title: p.title, category: p.category, workType: p.workType, description: p.description, skillsText: p.skills.join(", "),
    fileNames: [...p.fileNames], budgetKind: p.budget.kind === "range" ? "range" : "fixed",
    budgetMin: p.budget.min != null ? String(p.budget.min) : "", budgetMax: p.budget.max != null ? String(p.budget.max) : "",
    period: p.period, workMode: p.workMode, recruitDeadline: p.recruitDeadline,
  };
}

/**
 * 입력 글을 예산 기록으로. 예산은 필수인지 미확정이라([미확정 예산 필수]) 비워 두면 "예산 협의"(none)다.
 * 범위에서 최소만 있거나 최소가 최대보다 크면 null(입력 오류)을 돌려준다.
 */
export function budgetOf(f: Pick<ProjectForm, "budgetKind" | "budgetMin" | "budgetMax">): Budget | null {
  const min = parseMoney(f.budgetMin);
  if (f.budgetKind === "fixed") return min == null ? { kind: "none" } : { kind: "fixed", min };
  const max = parseMoney(f.budgetMax);
  if (min == null && max == null) return { kind: "none" };
  if (min == null || max == null || min > max) return null;
  return { kind: "range", min, max };
}

/** 입력 글을 저장할 값으로(예산이 잘못이면 예산만 "협의"로 두고 호출하는 쪽이 오류를 보인다) */
export function inputOf(f: ProjectForm): Omit<Project, "id" | "clientId" | "status" | "reviewNote" | "createdAt" | "updatedAt"> {
  return {
    title: f.title.trim(), category: f.category, workType: f.workType, description: f.description.trim(), skills: parseSkills(f.skillsText),
    fileNames: f.fileNames, budget: budgetOf(f) ?? { kind: "none" }, period: f.period.trim(), workMode: f.workMode, recruitDeadline: f.recruitDeadline,
  };
}

/** 입력 글이 하나라도 있는가(없으면 임시 저장 기록을 만들지 않는다) */
export const formTouched = (f: ProjectForm) =>
  Boolean(f.title.trim() || f.category || f.workType || f.description.trim() || f.skillsText.trim() || f.fileNames.length || f.budgetMin || f.budgetMax || f.period.trim() || f.workMode || f.recruitDeadline);

/** H-16 상태 필터: 그림의 4개. 그 밖의 상태(임시 저장, 모집 마감 등)는 "전체"에만 보인다(확인 항목 B3-9). */
export const PROJECT_FILTERS = ["모집 중", "검수 중", "보완 요청", "반려"] as const;

export function myProjects(projects: Project[], clientId: string, filter: string): Project[] {
  return projects
    .filter((p) => p.clientId === clientId && (!filter || p.status === filter))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** H-17: 내 관심 프로젝트(저장한 순서의 반대, 최근 것이 위) */
export function favoriteProjects(projects: Project[], favorites: { partnerId: string; projectId: string }[], partnerId: string): Project[] {
  return favorites
    .filter((f) => f.partnerId === partnerId)
    .map((f) => projects.find((p) => p.id === f.projectId))
    .filter((p): p is Project => !!p)
    .reverse();
}

/** H-18 상태 필터: 그림의 5개. 그 밖의 상태는 "전체"에 보이고, 그 상태의 지원이 있을 때만 필터에도 더한다(확인 항목 B3-9). */
export const APPLICATION_FILTERS = ["임시 저장", "제출됨", "선정", "미선정", "지원 종료"] as const;
export const OTHER_APPLICATION_STATUSES = ["계약 성립", "계약 불성립", "지원 취소"] as const;

export interface ApplicationRow { application: Application; project: Project | null }

export function myApplications(db: { applications: Application[]; projects: Project[] }, partnerId: string, filter: string): ApplicationRow[] {
  return db.applications
    .filter((a) => a.partnerId === partnerId && (!filter || a.status === filter))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((application) => ({ application, project: db.projects.find((p) => p.id === application.projectId) ?? null }));
}

// ---------- 묶음 4: 지원자 목록 ----------

export type ApplicantSort = "지원순" | "제안 금액 낮은순";

/** H-06 정렬: 지원순은 제출 시각이 빠른 순, 제안 금액 낮은순은 금액이 없는 지원을 맨 뒤에 둔다. */
export function sortApplicants(list: Application[], sort: ApplicantSort): Application[] {
  const bySubmit = (a: Application, b: Application) => (a.submittedAt ?? 0) - (b.submittedAt ?? 0);
  if (sort === "지원순") return [...list].sort(bySubmit);
  return [...list].sort((a, b) => {
    const x = a.proposedAmount ?? Infinity, y = b.proposedAmount ?? Infinity;
    return x === y ? bySubmit(a, b) : x < y ? -1 : 1;
  });
}

/** H-06 위쪽 표에 보이는 지원 상태와 접힌 묶음의 지원 상태(model screens.yaml H-06 states 기본). 임시 저장은 클라이언트에게 보이지 않는다. */
export const APPLICANT_MAIN = ["제출됨", "선정", "계약 성립", "계약 불성립"] as const;
export const APPLICANT_FOLDED = ["미선정", "지원 취소", "지원 종료"] as const;

export function applicantGroups(applications: Application[], projectId: string, sort: ApplicantSort) {
  const mine = applications.filter((a) => a.projectId === projectId);
  const pick = (names: readonly string[]) => sortApplicants(mine.filter((a) => names.includes(a.status)), sort);
  return { main: pick(APPLICANT_MAIN), folded: pick(APPLICANT_FOLDED) };
}
