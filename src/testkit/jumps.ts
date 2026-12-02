// 상태 바로가기(개발 참고 7절, 8절 재현표). 그림 상태마다 계정, 예시 데이터 세트, 열 주소를 정한다.
// 흐름 시험(tests/e2e/states.spec.ts)도 이 표를 읽어 상태마다 필수 문구가 보이는지 확인한다.
// 묶음마다 그 묶음의 상태를 더한다. 묶음 1: 21개(H-01 6, H-11~H-13 각 2, H-02 2, H-03 7). 묶음 2: 13개(H-14 4, H-15 2, H-27 1, H-28 1, H-29 2, H-30 3).
// 묶음 3: 14개(H-04 5, H-05 3, H-16 2, H-17 2, H-18 2). 기록이 하나도 없는 새 계정이 필요한 상태(빈 화면)는 fresh로 새 계정을 만들어 로그인한다.

import { ROUTES } from "@/app/routes";
import * as E from "@/domain/engine";
import { TEST_ACCOUNTS, type SeedSet } from "@/data/seed";
import { ymd } from "@/domain/display";
import type { Db } from "@/domain/types";

type AccountKey = keyof typeof TEST_ACCOUNTS;

export interface Jump {
  /** 하이파이 그림 상태 ID */
  id: string;
  /** 로그인할 테스트 계정. null이면 로그아웃 */
  account: AccountKey | null;
  /** 기록이 없는 새 계정을 만들어 로그인한다(빈 화면 상태). account는 null로 둔다 */
  fresh?: "client" | "partner";
  seed?: SeedSet;
  /** 예시 데이터를 채운 뒤 더할 기록(메일 등). now는 테스트 도구 시각 */
  prepare?: (db: Db, now: number) => void;
  /** 열 주소. 예시 데이터에서 프로젝트를 제목으로 찾는다 */
  path: (db: Db) => string;
  /** 그 상태에서 보여야 하는 문구 ID(data-copy) */
  expect: string[];
}

const byTitle = (title: string) => (db: Db) => {
  const p = db.projects.find((x) => x.title === title);
  return p ? ROUTES.project(p.id) : ROUTES.project("없음");
};
const fixed = (path: string) => () => path;
const DAY = 24 * 60 * 60 * 1000;
const lastToken = (db: Db) => db.mails.at(-1)?.token ?? "없음";
const NEW_EMAIL = "new@test.workbridge";
const CLIENT1 = "client1@test.workbridge";
const C1 = TEST_ACCOUNTS.client1.id, C2 = TEST_ACCOUNTS.client2.id, P1 = TEST_ACCOUNTS.partner1.id, P3 = TEST_ACCOUNTS.partner3.id, OP = TEST_ACCOUNTS.operator.id;

/** 기록이 없는 새 계정(H-16-b, H-17-b, H-18-b 빈 화면). 가입 명령으로 만든다. */
export const FRESH_EMAIL = { client: "fresh-client@test.workbridge", partner: "fresh-partner@test.workbridge" } as const;
export function createFresh(db: Db, kind: "client" | "partner", now: number): string {
  return E.completeSignup(db, { socialEmail: FRESH_EMAIL[kind], name: kind === "client" ? "새 클라이언트" : "새 파트너", role: kind, category: kind === "partner" ? "웹 개발" : undefined, terms: true, marketing: false }, now);
}

const fullInput = (now: number, patch: Partial<E.ProjectInput> = {}): E.ProjectInput => ({
  title: "시안 등록 프로젝트", category: "웹 개발", workType: "외주", description: "시안을 확인하려고 만든 업무 설명입니다.", skills: ["React"], fileNames: [],
  budget: { kind: "fixed", min: 1_500_000 }, period: "4주", workMode: "원격", recruitDeadline: ymd(now + 10 * DAY), ...patch,
});
const draftOf = (db: Db) => E.latestProjectDraft(db, C2);
const newPath = (o: Parameters<typeof ROUTES.newProject>[1]) => (db: Db) => ROUTES.newProject(draftOf(db)?.id, o);
const openTitle = (db: Db, title: string) => db.projects.find((x) => x.title === title)!;
const applyPath = (title: string, o?: Parameters<typeof ROUTES.apply>[1]) => (db: Db) => ROUTES.apply(openTitle(db, title).id, o);
const APPLY_TITLE = "브랜드 소개 랜딩 페이지 제작";

/** 모집 중 프로젝트 하나를 만든다(등록, 제출, 검수 통과) */
function makeOpen(db: Db, clientId: string, title: string, now: number): string {
  const id = E.saveProjectDraft(db, clientId, fullInput(now, { title }), now);
  E.submitProject(db, clientId, id, now, ymd(now));
  E.reviewProject(db, OP, id, "통과", "", now);
  return id;
}
const sub = (db: Db, partner: string, projectId: string, now: number) =>
  E.submitApplication(db, partner, projectId, { proposedAmount: 1_000_000, period: "4주", message: "지원합니다.", portfolioNames: [] }, now);

export const JUMPS: Jump[] = [
  { id: "H-01-a", account: null, path: fixed(ROUTES.home), expect: ["LD-L-01-7", "LD-L-01-8", "LD-L-06-1", "LD-B-03", "LD-L-11-1"] },
  { id: "H-01-b", account: "client1", path: fixed(ROUTES.home), expect: ["TX-GH-03", "TX-GH-04", "LD-L-06-1"] },
  { id: "H-01-c", account: "partner1", path: fixed("/?notice=K-01"), expect: ["LD-K-01", "LD-B-02", "TX-CM-07"] },
  { id: "H-01-d", account: "client1", path: fixed("/?notice=K-02"), expect: ["LD-K-02", "LD-B-01", "TX-CM-07"] },
  { id: "H-01-e", account: null, seed: "모집 중 0개", path: fixed(ROUTES.home), expect: ["LD-L-06-6", "LD-B-01"] },
  { id: "H-01-f", account: null, seed: "모집 중 1개", path: fixed(ROUTES.home), expect: ["LD-L-06-1", "LD-B-03"] },
  { id: "H-11-a", account: null, path: fixed(ROUTES.guide), expect: ["LD-L-04-1", "LD-L-04-3", "LD-L-01-7"] },
  { id: "H-11-b", account: "partner1", path: fixed(ROUTES.guide), expect: ["LD-L-04-1", "TX-GH-03"] },
  { id: "H-12-a", account: null, path: fixed(ROUTES.safety), expect: ["LD-L-05-1", "LD-L-05-2", "LD-L-05-3", "LD-L-05-4"] },
  { id: "H-12-b", account: "client1", path: fixed(ROUTES.safety), expect: ["LD-L-05-1", "TX-GH-03"] },
  { id: "H-13-a", account: null, path: fixed(ROUTES.faq), expect: ["LD-L-09-1", "LD-L-09-2", "LD-L-09-3", "LD-L-09-4"] },
  { id: "H-13-b", account: "partner1", path: fixed(ROUTES.faq), expect: ["LD-L-09-1", "TX-GH-03"] },
  { id: "H-02-a", account: "partner1", path: fixed(ROUTES.projects()), expect: ["TX-H02-01", "TX-H02-04", "TX-H02-12", "TX-H02-17"] },
  { id: "H-02-b", account: "partner1", path: fixed("/projects/?q=맞는 프로젝트가 없는 검색어"), expect: ["TX-H02-20", "TX-H02-21", "TX-H02-10"] },
  { id: "H-03-a", account: "client1", path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-23", "TX-H03-22", "TX-H03-24", "TX-H03-20"] },
  { id: "H-03-b", account: "client1", path: byTitle("회원 관리 기능 추가 개발"), expect: ["TX-H03-26", "TX-H03-34", "TX-H03-25", "TX-H03-27", "TX-H03-20"] },
  { id: "H-03-c", account: "partner2", path: byTitle("예약 관리 대시보드 개발"), expect: ["TX-H03-13", "TX-H03-14", "TX-H03-15"] },
  { id: "H-03-d", account: "partner1", path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-30"] },
  { id: "H-03-e", account: null, path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-13", "TX-H03-14", "LD-L-01-7"] },
  { id: "H-03-f", account: "partner2", path: byTitle("설문 결과 데이터 시각화"), expect: ["TX-H03-16", "TX-H03-17", "TX-H03-38"] },
  { id: "H-03-g", account: "partner2", path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-29", "TX-H03-14"] },
  // 묶음 2
  { id: "H-14-a", account: null, path: fixed(ROUTES.signup), expect: ["TX-H14-01", "TX-H14-03", "TX-H14-07", "TX-H14-08"] },
  { id: "H-14-b", account: null, path: fixed(ROUTES.signupWith({ email: CLIENT1 })), expect: ["TX-H14-09", "TX-H14-10", "TX-H14-11"] },
  // 인증 메일 만료: 이틀 전에 보낸 메일의 링크를 연다(남은 가입 단계가 H-14-c로 보낸다)
  { id: "H-14-c", account: null, prepare: (db, now) => { E.sendMail(db, NEW_EMAIL, "인증 메일", now - 2 * DAY); }, path: (db) => ROUTES.signupSteps({ token: lastToken(db) }), expect: ["TX-H14-13", "TX-H14-14"] },
  { id: "H-14-d", account: null, path: fixed(ROUTES.signupWith({ link: CLIENT1 })), expect: ["TX-H14-15", "TX-H14-16", "TX-H14-17"] },
  { id: "H-15-a", account: "client1", path: fixed(ROUTES.signupDone), expect: ["TX-H15-01", "TX-H15-02", "TX-H15-03", "TX-CM-10"] },
  { id: "H-15-b", account: "partner1", path: fixed(ROUTES.signupDone), expect: ["TX-H15-01", "TX-H15-05", "TX-H15-04", "TX-CM-10"] },
  { id: "H-27-a", account: null, path: fixed(ROUTES.loginRequired("B-01")), expect: ["TX-H27-01", "TX-H27-02", "TX-H27-03", "TX-H27-04"] },
  { id: "H-28-a", account: null, path: fixed(ROUTES.login()), expect: ["TX-H28-01", "TX-H28-02", "TX-H28-05", "TX-H28-06"] },
  { id: "H-29-a", account: null, path: fixed(ROUTES.passwordForgot()), expect: ["TX-H29-01", "TX-H29-02", "TX-H29-04", "TX-H29-05"] },
  { id: "H-29-b", account: null, prepare: (db, now) => { E.requestPasswordReset(db, CLIENT1, now); }, path: fixed(ROUTES.passwordForgot({ sent: CLIENT1 })), expect: ["TX-H29-07", "TX-H29-08", "TX-H29-09", "TX-H29-11"] },
  { id: "H-30-a", account: null, prepare: (db, now) => { E.sendMail(db, CLIENT1, "비밀번호 재설정", now); }, path: (db) => ROUTES.passwordReset({ token: lastToken(db) }), expect: ["TX-H30-01", "TX-H30-02", "TX-H30-05"] },
  { id: "H-30-b", account: null, path: fixed(ROUTES.passwordReset({ done: "1" })), expect: ["TX-H30-07", "TX-H30-08"] },
  { id: "H-30-c", account: null, prepare: (db, now) => { E.sendMail(db, CLIENT1, "비밀번호 재설정", now - 2 * DAY); }, path: (db) => ROUTES.passwordReset({ token: lastToken(db) }), expect: ["TX-H30-09", "TX-H30-10"] },
  // 묶음 3
  { id: "H-04-a", account: "client2", path: fixed(ROUTES.newProject()), expect: ["TX-H04-01", "TX-H04-06", "TX-H04-08", "TX-H04-09", "TX-H04-10", "TX-H04-11", "TX-H04-13"] },
  { id: "H-04-b", account: "client2", prepare: (db, now) => { E.saveProjectDraft(db, C2, fullInput(now), now); }, path: newPath({ step: 2 }), expect: ["TX-H04-18", "TX-H04-19", "TX-H04-20", "TX-H04-21", "TX-H04-22", "TX-H04-12", "TX-H04-13"] },
  { id: "H-04-c", account: "client2", prepare: (db, now) => { E.saveProjectDraft(db, C2, fullInput(now), now); }, path: newPath({ step: 3 }), expect: ["TX-H04-23", "TX-H04-24", "TX-H04-25", "TX-H04-26", "TX-H04-27", "TX-H04-28", "TX-H04-12", "TX-H04-14"] },
  // 입력 오류: 제목만 비운 임시 저장을 열고 입력 검사를 먼저 보인다
  { id: "H-04-d", account: "client2", prepare: (db, now) => { E.saveProjectDraft(db, C2, fullInput(now, { title: "" }), now); }, path: newPath({ step: 1, check: true }), expect: ["TX-CM-11", "TX-H04-29", "TX-H04-13"] },
  { id: "H-04-e", account: "client2", prepare: (db, now) => { E.saveProjectDraft(db, C2, fullInput(now), now); }, path: newPath({ step: 3, preview: true, busy: true }), expect: ["TX-H04-17", "TX-CM-03", "TX-H04-12", "TX-H03-04", "TX-H03-10"] },
  { id: "H-05-a", account: "partner1", path: applyPath(APPLY_TITLE), expect: ["TX-H05-05", "TX-H05-06", "TX-H05-08", "TX-H05-09", "TX-H05-10", "TX-H05-11", "TX-H05-12", "TX-H05-13"] },
  { id: "H-05-b", account: "partner1", path: applyPath(APPLY_TITLE, { check: true }), expect: ["TX-CM-11", "TX-H05-14", "TX-H05-15", "TX-H05-13"] },
  { id: "H-05-c", account: "partner1", path: applyPath(APPLY_TITLE, { busy: true }), expect: ["TX-H05-05", "TX-H05-12", "TX-CM-03"] },
  // 보여야 하는 행 네 개: 모집 중, 검수 중, 보완 요청, 반려(예시 데이터의 반려는 다른 클라이언트의 것이라 한 개를 더한다)
  { id: "H-16-a", account: "client1", prepare: (db, now) => {
    const id = E.saveProjectDraft(db, C1, fullInput(now, { title: "반려 시안 프로젝트" }), now);
    E.submitProject(db, C1, id, now, ymd(now));
    E.reviewProject(db, OP, id, "반려", "플랫폼 이용 규칙에 맞지 않는 업무입니다.", now);
  }, path: fixed(ROUTES.myProjects), expect: ["TX-H16-01", "TX-H16-02", "TX-H16-03", "TX-H16-04", "TX-H16-05", "TX-H16-06", "TX-H16-07", "TX-H16-08", "TX-H16-09", "TX-H16-10", "TX-H16-11"] },
  { id: "H-16-b", account: null, fresh: "client", path: fixed(ROUTES.myProjects), expect: ["TX-H16-01", "TX-H16-02", "TX-H16-12"] },
  // 카드 세 개: 모집 중 둘(예시 데이터)과 모집이 끝난 하나(더한다)
  { id: "H-17-a", account: "partner1", prepare: (db) => { E.setFavorite(db, P1, openTitle(db, "설문 결과 데이터 시각화").id, true); }, path: fixed(ROUTES.favorites), expect: ["TX-H17-01", "TX-H17-02", "TX-H17-03", "TX-H02-16", "TX-H02-17", "TX-H02-18"] },
  { id: "H-17-b", account: null, fresh: "partner", path: fixed(ROUTES.favorites), expect: ["TX-H17-01", "TX-H17-04", "TX-H17-05"] },
  // 행 다섯 종류: 임시 저장(더함), 제출됨, 선정, 미선정(더함), 지원 종료(더함)
  { id: "H-18-a", account: "partner1", prepare: (db, now) => {
    E.saveApplicationDraft(db, P1, openTitle(db, "모바일 앱 첫 화면 디자인").id, { period: "2주", message: "" }, now);
    const lost = makeOpen(db, C2, "미선정 시안 프로젝트", now);
    sub(db, P1, lost, now);
    const a3 = sub(db, P3, lost, now);
    const c = E.selectApplicant(db, C2, a3, now);
    E.confirmContract(db, C2, c, now);
    E.signContract(db, C2, c, now);
    E.signContract(db, P3, c, now);
    E.payContract(db, C2, c, now); // 대금 예치: 다른 지원자는 미선정(00 7.2)
    const ended = makeOpen(db, C2, "지원 종료 시안 프로젝트", now);
    sub(db, P1, ended, now);
    E.cancelProject(db, C2, ended, now);
  }, path: fixed(ROUTES.myApplications()), expect: ["TX-H18-01", "TX-H18-02", "TX-H18-03", "TX-H18-04", "TX-H18-05", "TX-H18-06", "TX-H18-07", "TX-H18-08", "TX-H18-09", "TX-H18-10", "TX-H18-11", "TX-H18-12", "TX-H18-13", "TX-H18-14", "TX-H18-15", "TX-H18-16"] },
  { id: "H-18-b", account: null, fresh: "partner", path: fixed(ROUTES.myApplications()), expect: ["TX-H18-01", "TX-H18-17", "TX-H18-18"] },
];
