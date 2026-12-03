// 경로 표(개발 참고 5절). 정적 내보내기라 끝 슬래시를 붙이고 ID는 쿼리 문자열로 넘긴다.
import type { Account } from "@/domain/types";

/** Link를 쓰지 않는 <a href>에 하위 경로를 붙인다(GitHub Pages 배포, next.config.ts basePath와 같은 값). */
export const withBase = (href: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${href}`;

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
  /** H-04. step는 1~3, preview는 미리보기, check는 입력 검사를 먼저 보임(H-04-d), busy는 제출 처리 중 표시(H-04-e) */
  newProject: (id?: string, o: { step?: number; preview?: boolean; check?: boolean; busy?: boolean } = {}) =>
    q("/projects/new/", { step: String(o.step ?? 1), id, preview: o.preview ? "1" : undefined, check: o.check ? "1" : undefined, busy: o.busy ? "1" : undefined }),
  myProjects: "/me/projects/",
  /** 등록 제출 직후: 내 프로젝트 목록에 TX-H04-35를 보인다 */
  myProjectsSubmitted: "/me/projects/?submitted=1",
  /** H-05. check는 입력 검사를 먼저 보임(H-05-b), busy는 제출 처리 중 표시(H-05-c) */
  apply: (projectId: string, o: { check?: boolean; busy?: boolean } = {}) =>
    q("/projects/apply/", { id: projectId, check: o.check ? "1" : undefined, busy: o.busy ? "1" : undefined }),
  favorites: "/me/favorites/",
  myApplications: (applicationId?: string) => q("/me/applications/", { id: applicationId }),
  applicants: (projectId: string) => q("/projects/applicants/", { id: projectId }),
  /** H-07. confirm은 선정 확인 상자를 먼저 보임(H-07-b) */
  application: (id: string, o: { confirm?: boolean } = {}) => q("/applications/view/", { id, confirm: o.confirm ? "1" : undefined }),
  contract: (id: string) => q("/contracts/view/", { id }),
  pay: (id: string) => q("/contracts/pay/", { id }),
  /** H-09. busy는 결제 처리 중 표시(H-09-b) */
  payBusy: (id: string) => q("/contracts/pay/", { id, busy: "1" }),
  progress: (id: string) => q("/contracts/progress/", { id }),
  /** H-19. 계약 대화방 또는 지원서 대화방 */
  chat: (thread: { contract?: string; application?: string }) => q("/chat/", thread),
  /** H-25. ended는 그 알림의 대상이 끝났을 때의 안내를 먼저 보임(H-25-c) */
  notifications: "/notifications/",
  notificationsEnded: (id: string) => q("/notifications/", { ended: id }),
  /** H-20. confirm은 완료 승인 확인 상자를 먼저 보임(H-20-b) */
  deliverable: (contractId: string, o: { confirm?: boolean } = {}) => q("/contracts/deliverable/", { id: contractId, confirm: o.confirm ? "1" : undefined }),
  /** H-21 */
  dispute: (contractId: string) => q("/contracts/dispute/", { id: contractId }),
  /** H-23. 모델에 경로가 없어 계약 단위 경로로 둠(확인 항목 B5-1) */
  reviewWrite: (contractId: string) => q("/contracts/review/", { id: contractId }),
  /**
   * 운영자 화면(H-31~H-34). id가 없으면 그 종류의 대기 목록을 보인다(확인 항목 B6-1).
   * mode는 입력 상태를 먼저 연다: H-31 supplement(보완 요청 사유, H-31-b), reject(반려 사유, H-31-c), H-32 ratio(부분 정산 비율, H-32-b).
   */
  opReview: (id?: string, mode?: "supplement" | "reject") => q("/operator/review/", { id, mode }),
  opDispute: (id?: string, mode?: "ratio") => q("/operator/dispute/", { id, mode }),
  opReviewReport: (id?: string) => q("/operator/review-report/", { id }),
  opMessageReport: (id?: string) => q("/operator/message-report/", { id }),
  // 범위 밖(준비 중 안내)
  terms: "/terms/",
  privacy: "/privacy/",
  support: "/support/",
  settlements: "/me/settlements/",
  reviews: "/me/reviews/",
  notificationSettings: "/notifications/settings/",
  /** H-26-b 푸시 권한 거부 안내를 먼저 보임(브라우저 알림 권한은 이번 판이 읽지 않아 주소 값으로 재현한다) */
  notificationSettingsDenied: "/notifications/settings/?push=denied",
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
  // 운영자는 운영자 HOME(등록 검수 대기 목록)으로 간다(확인 항목 B6-2)
  if (me.role === "operator") return ROUTES.opReview();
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
