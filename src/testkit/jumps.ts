// 상태 바로가기(개발 참고 7절, 8절 재현표). 그림 상태마다 계정, 예시 데이터 세트, 열 주소를 정한다.
// 흐름 시험(tests/e2e/states.spec.ts)도 이 표를 읽어 상태마다 필수 문구가 보이는지 확인한다.
// 묶음마다 그 묶음의 상태를 더한다. 묶음 1: 21개(H-01 6, H-11~H-13 각 2, H-02 2, H-03 7). 묶음 2: 13개(H-14 4, H-15 2, H-27 1, H-28 1, H-29 2, H-30 3).
// 묶음 3: 14개(H-04 5, H-05 3, H-16 2, H-17 2, H-18 2). 기록이 하나도 없는 새 계정이 필요한 상태(빈 화면)는 fresh로 새 계정을 만들어 로그인한다.
// 묶음 4: 23개(H-06 2, H-07 2, H-08 4, H-09 3, H-10 7, H-19 2, H-25 3). 묶음 1~4의 모델 그림 상태 71개를 모두 재현한다.
// 묶음 5: 15개(H-20 3, H-21 2, H-22 1, H-23 4, H-24 3, H-26 2). 누계 86개.
// 묶음 6: 9개(H-31 3, H-32 3, H-33 2, H-34 1). 누계 95개 = 모델의 그림 상태 95개를 모두 재현한다.

import { ROUTES } from "@/app/routes";
import * as E from "@/domain/engine";
import { TEST_ACCOUNTS, type SeedSet } from "@/data/seed";
import { ymd } from "@/domain/display";
import { targetEnded } from "@/domain/notify";
import type { Db } from "@/domain/types";

type AccountKey = keyof typeof TEST_ACCOUNTS;

export interface Jump {
  /** 하이파이 그림 상태 ID */
  id: string;
  /** 로그인할 테스트 계정. null이면 로그아웃 */
  account: AccountKey | null;
  /** 기록이 없는 새 계정을 만들어 로그인한다(빈 화면 상태). account는 null로 둔다 */
  fresh?: "client" | "partner";
  /** fresh 계정의 가입 알림(N-01)을 지운다(알림함 빈 화면 H-25-b) */
  noNotifications?: boolean;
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
  // 하이파이 H-02-a는 고른 조건 칩(모바일)과 "더 보기"(결과 10개 초과)가 보인다(대조 F-05). 분야 필터를 건 주소로 열고 웹 개발 모집 중 프로젝트를 9개 더한다.
  { id: "H-02-a", account: "partner1", prepare: (db, now) => { for (let i = 1; i <= 9; i++) makeOpen(db, C2, `웹 개발 추가 모집 ${i}`, now); }, path: fixed(ROUTES.projects("웹 개발")), expect: ["TX-H02-01", "TX-H02-04", "TX-H02-12", "TX-H02-17", "TX-H02-19"] },
  { id: "H-02-b", account: "partner1", path: fixed("/projects/?category=웹 개발&q=맞는 프로젝트가 없는 검색어"), expect: ["TX-H02-20", "TX-H02-21", "TX-H02-10"] },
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
  // 미리보기에 "참고 파일" 구역이 보이게 파일 하나를 넣는다(하이파이 H-04-e, 대조 F-04와 같은 원인)
  { id: "H-04-e", account: "client2", prepare: (db, now) => { E.saveProjectDraft(db, C2, fullInput(now, { fileNames: ["시안 등록 요구사항.pdf"] }), now); }, path: newPath({ step: 3, preview: true, busy: true }), expect: ["TX-H04-17", "TX-CM-03", "TX-H04-12", "TX-H03-04", "TX-H03-10"] },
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

// ---------- 묶음 4 ----------

const byProject = (db: Db, title: string) => db.projects.find((x) => x.title === title)!;
const contractOf = (db: Db, title: string) => db.contracts.filter((c) => c.projectId === byProject(db, title).id).at(-1)!;
const onContract = (title: string, to: (id: string) => string) => (db: Db) => to(contractOf(db, title).id);
const applicantsOf = (title: string) => (db: Db) => ROUTES.applicants(byProject(db, title).id);
const appOf = (db: Db, title: string, partner: string) => db.applications.find((a) => a.projectId === byProject(db, title).id && a.partnerId === partner)!;
const OPEN_TITLE = "쇼핑몰 상품 상세 페이지 개편"; // 지원자 2명(P1, P3)
const ZERO_TITLE = "모바일 앱 첫 화면 디자인"; // 지원자 0명
const K1 = "포트폴리오 사이트 리뉴얼"; // 계약 중, 확정 전(P1)
const K2 = "앱 아이콘 세트 제작"; // 확정 뒤 서명 전(P2)
const K3 = "회원 관리 기능 추가 개발"; // 결제 대기(P3)
const RUN = "관리자 페이지 화면 개발"; // 진행 중(P1)
const WAIT = "상세 페이지 배너 디자인"; // 완료 승인 대기(P2)
const DISPUTE = "결제 연동 모듈 개발"; // 분쟁(P3)
const DONE = "블로그 썸네일 템플릿 제작"; // 완료(P2)
const CUT = "예약 알림 메시지 기능 개발"; // 분쟁 조정 뒤 계약 취소 C-05(P1)

JUMPS.push(
  { id: "H-06-a", account: "client1", path: applicantsOf(OPEN_TITLE), expect: ["TX-H06-01", "TX-H06-02", "TX-H06-03", "TX-H06-04", "TX-H06-05", "TX-H06-06", "TX-H06-15", "TX-H06-16", "TX-H06-17"] },
  { id: "H-06-b", account: "client1", path: applicantsOf(ZERO_TITLE), expect: ["TX-H06-01", "TX-H06-18", "TX-H06-19", "TX-H06-20"] },
  // 포트폴리오 카드가 보이도록 지원서에 포트폴리오 이름을 더한다(예시 데이터의 지원서는 비어 있다)
  { id: "H-07-a", account: "client1", prepare: (db) => { appOf(db, OPEN_TITLE, P1).portfolioNames = ["정하율 포트폴리오.pdf"]; },
    path: (db) => ROUTES.application(appOf(db, OPEN_TITLE, P1).id), expect: ["TX-H07-01", "TX-H07-02", "TX-H07-03", "TX-H07-04", "TX-H07-05", "TX-H07-06", "TX-H07-07", "TX-H07-08"] },
  { id: "H-07-b", account: "client1", path: (db) => ROUTES.application(appOf(db, OPEN_TITLE, P1).id, { confirm: true }), expect: ["TX-H07-10", "TX-H07-11", "TX-H07-12", "TX-H07-13"] },
  // 파트너 보기: 클라이언트가 확정하고 서명한 뒤(H-08-a)
  { id: "H-08-a", account: "partner2", prepare: (db, now) => { E.signContract(db, C1, contractOf(db, K2).id, now); },
    path: onContract(K2, ROUTES.contract), expect: ["TX-H08-01", "TX-H08-02", "TX-H08-05", "TX-H08-19", "TX-H08-20", "TX-H08-22", "TX-H08-21", "TX-H08-23", "TX-H08-24", "TX-H08-25", "TX-H08-26"] },
  { id: "H-08-b", account: "client1", path: onContract(K3, ROUTES.contract), expect: ["TX-H08-01", "TX-H08-30", "TX-H08-32", "TX-H08-31", "TX-H08-28", "TX-H08-19", "TX-H08-22"] },
  { id: "H-08-c", account: "client1", path: onContract(K1, ROUTES.contract), expect: ["TX-H08-27", "TX-H08-36", "TX-H08-28", "TX-H08-21"] },
  { id: "H-08-d", account: "client1", path: onContract(K2, ROUTES.contract), expect: ["TX-H08-38", "TX-H08-36", "TX-H08-37", "TX-H08-28"] },
  { id: "H-09-a", account: "client1", path: onContract(K3, ROUTES.pay), expect: ["TX-H09-01", "TX-H09-02", "TX-H09-03", "TX-H09-04", "TX-H09-05", "TX-H09-06", "TX-H09-07", "TX-H09-08", "TX-H09-09", "TX-H09-10", "TX-H09-11", "TX-H09-12"] },
  { id: "H-09-b", account: "client1", path: onContract(K3, ROUTES.payBusy), expect: ["TX-CM-03", "TX-H09-10", "TX-H09-12"] },
  // 결제 실패: 다음 모의 결제를 실패로 정하고 한 번 결제한다(실패 기록과 N-19가 남는다)
  { id: "H-09-c", account: "client1", prepare: (db, now) => { db.nextPaymentFails = true; E.payContract(db, C1, contractOf(db, K3).id, now); },
    path: onContract(K3, ROUTES.pay), expect: ["TX-H09-13", "TX-H09-14", "TX-H09-11"] },
  { id: "H-10-a", account: "partner1", path: onContract(RUN, ROUTES.progress), expect: ["TX-H10-01", "TX-H10-02", "TX-H10-03", "TX-H10-04", "TX-H10-05", "TX-H10-06", "TX-H10-07", "TX-H10-08", "TX-H10-09"] },
  { id: "H-10-b", account: "partner3", path: onContract(DISPUTE, ROUTES.progress), expect: ["TX-H10-01", "TX-H10-10", "TX-H10-11", "TX-H10-12", "TX-H10-13", "TX-H10-06", "TX-H10-18", "TX-H10-07"] },
  { id: "H-10-c", account: "client1", path: onContract(RUN, ROUTES.progress), expect: ["TX-H10-01", "TX-H10-06", "TX-H10-09"] },
  { id: "H-10-d", account: "client1", path: onContract(WAIT, ROUTES.progress), expect: ["TX-H08-08", "TX-H10-17", "TX-H10-06"] },
  { id: "H-10-e", account: "client1", path: onContract(DISPUTE, ROUTES.progress), expect: ["TX-H10-10", "TX-H10-11", "TX-H10-12", "TX-H10-13", "TX-H10-18", "TX-H10-07"] },
  { id: "H-10-f", account: "client1", path: onContract(DONE, ROUTES.progress), expect: ["TX-H08-09", "TX-H10-19", "TX-H10-06"] },
  { id: "H-10-g", account: "client1", path: onContract(CUT, ROUTES.progress), expect: ["TX-H10-20", "TX-H10-21", "TX-H10-12", "TX-H10-06"] },
  { id: "H-19-a", account: "client1", path: onContract(DISPUTE, (id) => ROUTES.chat({ contract: id })), expect: ["TX-H19-01", "TX-H19-03"] },
  // 직거래 경고: 파트너가 전화번호가 든 메시지를 보낸다
  { id: "H-19-b", account: "client1", prepare: (db, now) => { E.sendMessage(db, TEST_ACCOUNTS.partner3.id, `contract:${contractOf(db, DISPUTE).id}`, "카카오톡으로 연락 주세요. 010-1234-5678", now); },
    path: onContract(DISPUTE, (id) => ROUTES.chat({ contract: id })), expect: ["TX-H19-04", "TX-H19-05", "TX-H19-01", "TX-H19-03"] },
  // 알림함: 오래된 절반은 읽음으로 두고, 같은 프로젝트의 새 지원자 3명을 지금 시각으로 더해 한 줄로 묶이게 한다
  { id: "H-25-a", account: "client1", prepare: (db, now) => {
    for (const partner of [P1, TEST_ACCOUNTS.partner2.id, TEST_ACCOUNTS.partner3.id]) sub(db, partner, byProject(db, ZERO_TITLE).id, now);
    const mine = db.notifications.filter((n) => n.userId === C1 && n.createdAt < now);
    E.markNotificationsRead(db, C1, mine.slice(0, Math.floor(mine.length / 2)).map((n) => n.id), now);
  }, path: fixed(ROUTES.notifications), expect: ["TX-H25-01", "TX-H25-02", "TX-H25-03"] },
  { id: "H-25-b", account: null, fresh: "client", noNotifications: true, path: fixed(ROUTES.notifications), expect: ["TX-H25-01", "TX-H25-04", "TX-H25-03"] },
  // 대상 무효 안내: 모집이 끝난 프로젝트의 추천 알림(N-06)을 누른 직후
  { id: "H-25-c", account: "partner1", path: (db) => {
    const n = db.notifications.find((x) => x.userId === P1 && x.eventId === "N-06" && targetEnded(db, x));
    return ROUTES.notificationsEnded(n?.id ?? "없음");
  }, expect: ["TX-H25-01", "TX-H25-05", "TX-H25-06"] },
);

// ---------- 묶음 5 ----------

const REV = "랜딩 페이지 문구 교정"; // 완료, 리뷰 기한 안, 양쪽 모두 리뷰 전(클라이언트 C1, 파트너 P1)

/** 리뷰 쓰기 화면에 쓸 계약 */
const reviewPath = (title: string) => (db: Db) => ROUTES.reviewWrite(contractOf(db, title).id);
const reviewOf = (db: Db, author: string, title: string) => db.reviews.find((r) => r.authorId === author && r.contractId === contractOf(db, title).id)!;

/** 리뷰 기한 안에 끝난 계약 하나를 더한다(클라이언트 C1과 파트너). 파트너와 C1 모두 아직 리뷰를 쓰지 않았다(H-24 "리뷰 쓰기" 버튼이 보이는 상태). */
function addCompleted(db: Db, partner: string, category: string, title: string, now: number): string {
  const pid = makeOpen(db, C1, title, now);
  const p = db.projects.find((x) => x.id === pid)!;
  p.category = category;
  const aid = E.submitApplication(db, partner, pid, { proposedAmount: 500_000, period: "2주", message: "지원합니다.", portfolioNames: [] }, now);
  const cid = E.selectApplicant(db, C1, aid, now);
  E.editContract(db, C1, cid, { dueDate: ymd(now + 14 * DAY) }, now);
  E.confirmContract(db, C1, cid, now);
  E.signContract(db, C1, cid, now);
  E.signContract(db, partner, cid, now);
  E.payContract(db, C1, cid, now);
  E.submitDeliverable(db, partner, cid, { note: "결과물을 전달드립니다.", fileNames: [] }, now);
  E.approveCompletion(db, C1, cid, now);
  return cid;
}

JUMPS.push(
  { id: "H-20-a", account: "client1", path: onContract(WAIT, ROUTES.deliverable), expect: ["TX-H20-01", "TX-H20-02", "TX-H20-03", "TX-H20-04", "TX-H20-05", "TX-H20-06", "TX-H20-07", "TX-H20-08", "TX-H20-09"] },
  { id: "H-20-b", account: "client1", path: onContract(WAIT, (id) => ROUTES.deliverable(id, { confirm: true })), expect: ["TX-H20-10", "TX-H20-11", "TX-H20-12", "TX-H20-13"] },
  // 확인 기한 경과: 자동 완료 승인을 한 뒤의 안내(05 예외 9행)
  { id: "H-20-c", account: "client1", prepare: (db, now) => { E.applyDeadlines(db, now + 8 * DAY); }, path: onContract(WAIT, ROUTES.deliverable), expect: ["TX-H20-01", "TX-H20-02", "TX-H20-14"] },
  { id: "H-21-a", account: "client1", path: onContract(DISPUTE, ROUTES.dispute), expect: ["TX-H21-01", "TX-H21-02", "TX-H21-03", "TX-H21-04", "TX-H21-05", "TX-H21-06", "TX-H21-07"] },
  { id: "H-21-b", account: "client1", path: onContract(CUT, ROUTES.dispute), expect: ["TX-H21-01", "TX-H21-12", "TX-H21-08", "TX-H21-10", "TX-H21-07"] },
  { id: "H-22-a", account: "partner2", path: fixed(ROUTES.settlements), expect: ["TX-H22-01", "TX-H22-02", "TX-H22-03", "TX-H22-04", "TX-H22-05", "TX-H22-06"] },
  { id: "H-23-a", account: "client1", path: reviewPath(REV), expect: ["TX-H23-01", "TX-H23-02", "TX-H23-03", "TX-H23-04", "TX-H23-09", "TX-H23-10", "TX-H23-11", "TX-H23-12", "TX-H23-05", "TX-H23-06", "TX-H23-07", "TX-H23-08"] },
  { id: "H-23-b", account: "partner1", path: reviewPath(REV), expect: ["TX-H23-01", "TX-H23-03", "TX-H23-13", "TX-H23-14", "TX-H23-15", "TX-H23-16", "TX-H23-07", "TX-H23-08"] },
  // 작성 불가: 리뷰 기한이 지난 계약(분쟁 조정 C-05)
  { id: "H-23-c", account: "client1", path: reviewPath(CUT), expect: ["TX-H23-01", "TX-H23-17", "TX-H23-18", "TX-CM-10"] },
  // 상대 기다림: 내가 먼저 제출한 뒤
  { id: "H-23-d", account: "client1", prepare: (db, now) => { E.submitReview(db, C1, contractOf(db, REV).id, { stars: 4, items: [4, 4, 4, 4], text: "" }, now); }, path: reviewPath(REV), expect: ["TX-H23-01", "TX-H23-21"] },
  // 양쪽 공개와 답글: 예시 데이터의 완료 계약(파트너 P2가 받은 리뷰와 내 답글). 리뷰 쓰기 버튼은 쓸 계약이 있는 사람에게만 보인다
  // 하이파이는 세 상태 모두 "리뷰 쓰기"가 보인다. 쓸 수 있는 계약(리뷰 기한 안의 끝난 계약)을 준비한다.
  { id: "H-24-a", account: "partner2", prepare: (db, now) => { addCompleted(db, P2, "디자인", "리뷰 쓰기용 배너 제작", now); }, path: fixed(ROUTES.reviews), expect: ["TX-H24-01", "TX-H24-02", "TX-H24-03", "TX-H24-06", "TX-H24-05"] },
  // 받은 리뷰가 없고 쓸 계약만 있는 파트너(예시 데이터의 P1: 랜딩 페이지 문구 교정)
  { id: "H-24-b", account: "partner1", path: fixed(ROUTES.reviews), expect: ["TX-H24-01", "TX-H24-03", "TX-H24-07"] },
  // 가려진 리뷰: 클라이언트가 쓴 리뷰를 파트너가 신고하고 운영자가 위반으로 판정했다
  { id: "H-24-c", account: "partner1", prepare: (db, now) => {
    const c = contractOf(db, REV).id;
    E.submitReview(db, C1, c, { stars: 2, items: [2, 2, 2, 2], text: "불친절했습니다." }, now);
    E.submitReview(db, P1, c, { stars: 5, items: [5, 5, 5, 5], text: "감사합니다." }, now);
    E.reportReview(db, P1, reviewOf(db, C1, REV).id);
    E.moderateReview(db, OP, reviewOf(db, C1, REV).id, "위반");
    // 공개됐고 답글이 없는 리뷰(답글 쓰기와 신고가 보인다)와, 아직 쓰지 않은 계약(리뷰 쓰기가 보인다)
    const open = addCompleted(db, P1, "웹 개발", "답글 시험용 페이지 개발", now);
    E.submitReview(db, C1, open, { stars: 4, items: [4, 4, 4, 4], text: "일정에 맞춰 전달해 주셨습니다." }, now);
    E.submitReview(db, P1, open, { stars: 5, items: [5, 5, 5, 5], text: "감사합니다." }, now);
    addCompleted(db, P1, "웹 개발", "리뷰 쓰기용 문서 작성", now);
  }, path: fixed(ROUTES.reviews), expect: ["TX-H24-01", "TX-H24-03", "TX-H24-04", "TX-H24-05", "TX-H24-08"] },
  { id: "H-26-a", account: "client1", path: fixed(ROUTES.notificationSettings), expect: ["TX-H26-01", "TX-H26-02", "TX-H26-03", "TX-H26-04", "TX-H26-05"] },
  { id: "H-26-b", account: "client1", path: fixed(ROUTES.notificationSettingsDenied), expect: ["TX-H26-01", "TX-H26-06", "TX-H26-03"] },
);

// ---------- 묶음 6 ----------

const P2 = TEST_ACCOUNTS.partner2.id;
const REVIEWING = "고객 문의 챗봇 기획"; // 검수 중(예시 데이터)
const CUT_MUTUAL = RUN; // 진행 중 계약. 분쟁을 접수한 뒤 양측이 합의해 취소한다(H-32-c)
const reviewing = (db: Db) => db.projects.find((p) => p.title === REVIEWING)!.id;
const msgLast = (db: Db) => db.messages.at(-1)!.id;

JUMPS.push(
  { id: "H-31-a", account: "operator", path: (db) => ROUTES.opReview(reviewing(db)), expect: ["TX-OP-01", "TX-OP-02", "TX-OP-03", "TX-OP-04", "TX-OP-05", "TX-H31-01", "TX-H31-02", "TX-H31-03", "TX-H31-04", "TX-H31-05", "TX-H31-06", "TX-H31-07", "TX-H31-08", "TX-H31-09", "TX-H31-10", "TX-H31-11"] },
  { id: "H-31-b", account: "operator", path: (db) => ROUTES.opReview(reviewing(db), "supplement"), expect: ["TX-H31-01", "TX-H31-12", "TX-H31-14", "TX-H31-16", "TX-H31-18"] },
  { id: "H-31-c", account: "operator", path: (db) => ROUTES.opReview(reviewing(db), "reject"), expect: ["TX-H31-01", "TX-H31-13", "TX-H31-14", "TX-H31-15", "TX-H31-17", "TX-H31-18"] },
  { id: "H-32-a", account: "operator", path: (db) => ROUTES.opDispute(contractOf(db, DISPUTE).id), expect: ["TX-H32-01", "TX-H21-03", "TX-H32-02", "TX-H32-03", "TX-H32-04", "TX-H21-04", "TX-H32-05", "TX-H32-19", "TX-H32-06", "TX-H32-07", "TX-H21-08", "TX-H32-08", "TX-H32-09", "TX-H32-10", "TX-H32-11"] },
  { id: "H-32-b", account: "operator", path: (db) => ROUTES.opDispute(contractOf(db, DISPUTE).id, "ratio"), expect: ["TX-H32-01", "TX-H32-12", "TX-H32-13", "TX-H32-14", "TX-H32-15"] },
  // 합의 취소로 끝남: 분쟁을 접수한 계약을 양측이 합의해 취소한다(운영자가 정하기 전, C-04)
  { id: "H-32-c", account: "operator", prepare: (db, now) => {
    const id = contractOf(db, CUT_MUTUAL).id;
    E.fileDispute(db, C1, id, now);
    E.requestMutualCancel(db, P1, id, 50, now);
    E.respondMutualCancel(db, C1, id, true, now);
  }, path: (db) => ROUTES.opDispute(contractOf(db, CUT_MUTUAL).id), expect: ["TX-H32-01", "TX-H21-12", "TX-H32-06", "TX-H32-17", "TX-H32-18"] },
  // 신고된 리뷰: 예시 데이터의 완료 계약에서 파트너 P2가 받은 리뷰를 신고한다
  { id: "H-33-a", account: "operator", prepare: (db) => { E.reportReview(db, P2, reviewOf(db, C1, DONE).id); }, path: (db) => ROUTES.opReviewReport(reviewOf(db, C1, DONE).id), expect: ["TX-H33-01", "TX-H33-02", "TX-H33-03", "TX-H33-04"] },
  { id: "H-33-b", account: "operator", prepare: (db) => { E.reportReview(db, P2, reviewOf(db, C1, DONE).id); E.moderateReview(db, OP, reviewOf(db, C1, DONE).id, "위반"); }, path: (db) => ROUTES.opReviewReport(reviewOf(db, C1, DONE).id), expect: ["TX-H33-01", "TX-H24-08", "TX-H33-05", "TX-H32-18"] },
  // 신고된 메시지: 직거래 경고가 붙은 메시지를 클라이언트가 신고한다
  { id: "H-34-a", account: "operator", prepare: (db, now) => {
    const m = E.sendMessage(db, P3, `contract:${contractOf(db, DISPUTE).id}`, "카카오톡으로 연락 주세요. 010-1234-5678", now);
    E.reportMessage(db, C1, m);
  }, path: (db) => ROUTES.opMessageReport(msgLast(db)), expect: ["TX-H34-01", "TX-H34-02", "TX-H34-03", "TX-H34-04", "TX-H34-05", "TX-H34-06"] },
);
