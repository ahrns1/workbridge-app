// 경로 표(개발 참고 5절). 정적 내보내기라 끝 슬래시를 붙이고 ID는 쿼리 문자열로 넘긴다.
import type { Account } from "@/domain/types";

const q = (path: string, params: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const str = s.toString();
  return str ? `${path}?${str}` : path;
};

export const ROUTES = {
  home: "/",
  guide: "/guide/",
  safety: "/safety/",
  faq: "/faq/",
  projects: (category?: string) => q("/projects/", { category }),
  project: (id: string) => q("/projects/view/", { id }),
  signup: "/signup/",
  /** H-14 상태: email은 칸 채우기(H-14-b), link는 계정 연결 질문(H-14-d), expired는 만료 링크(H-14-c) */
  signupWith: (p: { next?: string; email?: string; link?: string; expired?: string }) => q("/signup/", p),
  /** 남은 가입 단계(약관 동의, 역할, 기본 정보). 인증 메일 링크 또는 소셜 인증(테스트) 이메일로 연다 */
  signupSteps: (p: { token?: string; social?: string; next?: string }) => q("/signup/verify/", p),
  signupSocial: (mode: "signup" | "login", next?: string) => q("/signup/social/", { mode, next }),
  signupDone: "/signup/done/",
  loginRequired: (next?: string) => q("/login-required/", { next }),
  login: (next?: string, email?: string) => q("/login/", { next, email }),
  passwordForgot: (p: { email?: string; sent?: string } = {}) => q("/password/forgot/", p),
  passwordReset: (p: { token?: string; done?: string }) => q("/password/reset/", p),
  newProject: (id?: string) => q("/projects/new/", { step: "1", id }),
  myProjects: "/me/projects/",
  apply: (projectId: string) => q("/projects/apply/", { id: projectId }),
  favorites: "/me/favorites/",
  myApplications: (applicationId?: string) => q("/me/applications/", { id: applicationId }),
  applicants: (projectId: string) => q("/projects/applicants/", { id: projectId }),
  contract: (id: string) => q("/contracts/view/", { id }),
  pay: (id: string) => q("/contracts/pay/", { id }),
  progress: (id: string) => q("/contracts/progress/", { id }),
  notifications: "/notifications/",
  // 범위 밖(준비 중 안내)
  terms: "/terms/",
  privacy: "/privacy/",
  support: "/support/",
  settlements: "/me/settlements/",
  reviews: "/me/reviews/",
  notificationSettings: "/notifications/settings/",
} as const;

/** 역할 버튼(landing.yaml ctas) */
export type Cta = "B-01" | "B-02" | "B-03";

/**
 * 역할 버튼을 누른 사람이 갈 곳(landing.yaml F-01, F-02, F-05).
 * 로그인하지 않았으면 로그인 유도 화면에 복귀 의도(버튼 ID, O-07)를 넘긴다.
 * 역할이 맞지 않으면 HOME 안내 띠(K-01: 등록을 누른 파트너, K-02: 찾기를 누른 클라이언트).
 */
export function ctaHref(cta: Cta, me: Account | null): string {
  if (!me) return ROUTES.loginRequired(cta);
  if (cta === "B-01") return me.role === "client" ? ROUTES.newProject() : "/?notice=K-01";
  return me.role === "partner" ? ROUTES.projects() : "/?notice=K-02";
}

/**
 * 로그인 유도의 복귀 의도(O-07 허용 목록, HD-06 A): 역할 버튼 ID(B-01~B-03) 또는 프로젝트 ID 하나.
 * 그 밖의 값(바깥 주소, 다른 경로)은 버린다.
 */
export function parseNext(raw: string | null | undefined): { cta: Cta } | { project: string } | null {
  if (!raw) return null;
  if (raw === "B-01" || raw === "B-02" || raw === "B-03") return { cta: raw };
  if (/^p-[\w-]+$/.test(raw)) return { project: raw };
  return null;
}

/** 로그인 뒤 갈 곳(H-28 "로그인 전에 열려던 화면"). 복귀 의도가 없으면 HOME. */
export function afterLogin(raw: string | null | undefined, me: Account): string {
  const n = parseNext(raw);
  if (!n) return ROUTES.home;
  return "cta" in n ? ctaHref(n.cta, me) : ROUTES.project(n.project);
}

/**
 * 가입 뒤 갈 곳(01 예외 8행): 고른 역할이 원래 행동에 맞으면 원래 화면, 아니면 가입 완료 화면.
 * 등록(B-01)은 클라이언트, 찾기(B-02, B-03)와 프로젝트 상세의 지원과 관심 저장은 파트너의 행동이다.
 */
export function afterSignup(raw: string | null | undefined, me: Account): string {
  const n = parseNext(raw);
  if (!n) return ROUTES.signupDone;
  const want = "cta" in n ? (n.cta === "B-01" ? "client" : "partner") : "partner";
  return me.role === want ? afterLogin(raw, me) : ROUTES.signupDone;
}
