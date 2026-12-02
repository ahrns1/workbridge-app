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
  loginRequired: (next?: string) => q("/login-required/", { next }),
  login: (next?: string) => q("/login/", { next }),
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
