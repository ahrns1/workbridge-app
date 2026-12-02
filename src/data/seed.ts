// 예시 데이터. 이름과 내용은 모두 지어낸 것이다(개발 참고 8절).
// 엔진 명령을 차례로 실행해 만든다(묶음 5부터 결과물 제출, 완료 승인, 분쟁, 분쟁 조정, 리뷰도 명령으로 만든다).

import * as E from "@/domain/engine";
import type { Db } from "@/domain/types";
import type { ProjectInput } from "@/domain/engine";

export type SeedSet = "기본" | "모집 중 0개" | "모집 중 1개";

export const TEST_ACCOUNTS = {
  client1: { id: "u-client1", email: "client1@test.workbridge", name: "한서진", role: "client" as const },
  client2: { id: "u-client2", email: "client2@test.workbridge", name: "오민재", role: "client" as const },
  partner1: { id: "u-partner1", email: "partner1@test.workbridge", name: "정하율", role: "partner" as const, category: "웹 개발", skills: ["React", "TypeScript"] },
  partner2: { id: "u-partner2", email: "partner2@test.workbridge", name: "백도윤", role: "partner" as const, category: "디자인", skills: ["Figma", "UI 디자인"] },
  partner3: { id: "u-partner3", email: "partner3@test.workbridge", name: "문서아", role: "partner" as const, category: "웹 개발", skills: ["Next.js", "Node.js"] },
  operator: { id: "u-operator", email: "operator@test.workbridge", name: "운영자", role: "operator" as const },
};

const DAY = 24 * 60 * 60 * 1000;
const ymd = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function project(title: string, category: string, extra: Partial<ProjectInput>, now: number): ProjectInput {
  return {
    title, category, workType: "외주",
    description: `${title}를 맡아 줄 파트너를 찾습니다. 업무 범위와 결과물은 상세 설명을 보고 지원해 주십시오.`,
    skills: category === "디자인" ? ["Figma", "UI 디자인"] : ["React", "TypeScript"],
    // 참고 파일 하나(하이파이 H-03 S4 "참고 파일" 구역 재현, 대조 F-04)
    fileNames: [`${title} 요구사항.pdf`], budget: { kind: "fixed", min: 1_500_000 }, period: "4주", workMode: "원격",
    recruitDeadline: ymd(now + 10 * DAY), ...extra,
  };
}

export function buildSeed(now: number, set: SeedSet = "기본"): Db {
  const db = E.emptyDb();
  const t = (daysAgo: number) => now - daysAgo * DAY;
  for (const a of Object.values(TEST_ACCOUNTS)) {
    db.accounts.push({
      id: a.id, email: a.email, name: a.name, role: a.role, emailVerified: true, socialLinked: false,
      profile: { category: "category" in a ? a.category : "", skills: "skills" in a ? a.skills : [], portfolioNames: a.role === "partner" ? [`${a.name} 포트폴리오.pdf`] : [] },
      createdAt: t(60),
      // 파트너는 마케팅 수신에 동의한 것으로 둔다(N-06 추천 알림이 알림함에 남게)
      consent: { termsAt: t(60), marketing: a.role === "partner" },
    });
  }
  const { client1: C1, client2: C2, partner1: P1, partner2: P2, partner3: P3, operator: OP } = TEST_ACCOUNTS;

  /** 등록하고 검수 통과까지 */
  const open = (client: string, input: ProjectInput, at: number) => {
    const id = E.saveProjectDraft(db, client, input, at);
    E.submitProject(db, client, id, at, ymd(at));
    E.reviewProject(db, OP.id, id, "통과", "", at + 1000);
    return id;
  };
  const apply = (partner: string, projectId: string, amount: number, at: number) =>
    E.submitApplication(db, partner, projectId, { proposedAmount: amount, period: "4주", message: "비슷한 작업을 여러 번 했습니다. 일정에 맞춰 진행하겠습니다.", portfolioNames: [] }, at);

  // 모집 중 프로젝트(세트에 따라 0개, 1개, 5개)
  const openCount = set === "모집 중 0개" ? 0 : set === "모집 중 1개" ? 1 : 5;
  // 예산, 기간, 근무 방식, 모집 마감일을 나누어 프로젝트 찾기의 필터와 정렬을 시험할 수 있게 한다(지어낸 값).
  const openSpecs: [string, string, string, Partial<ProjectInput>][] = [
    [C1.id, "쇼핑몰 상품 상세 페이지 개편", "웹 개발", {}],
    [C1.id, "모바일 앱 첫 화면 디자인", "디자인", { budget: { kind: "fixed", min: 800_000 }, period: "2주", recruitDeadline: ymd(now + 5 * DAY) }],
    [C2.id, "예약 관리 대시보드 개발", "웹 개발", { budget: { kind: "range", min: 3_000_000, max: 4_000_000 }, period: "8주", workMode: "상주", workType: "상주", recruitDeadline: ymd(now + 14 * DAY) }],
    [C2.id, "브랜드 소개 랜딩 페이지 제작", "웹 개발", { budget: { kind: "none" }, period: "3주", recruitDeadline: ymd(now + 7 * DAY) }],
    [C1.id, "사내 교육 영상 자막 편집", "영상", { budget: { kind: "fixed", min: 500_000 }, period: "1주", recruitDeadline: ymd(now + 3 * DAY) }],
  ];
  const openIds = openSpecs.slice(0, openCount).map(([c, title, cat, extra], i) => open(c, project(title, cat, extra, now), t(20 - i)));
  if (openIds[0]) {
    apply(P1.id, openIds[0], 1_400_000, t(15));
    apply(P3.id, openIds[0], 1_600_000, t(14));
    E.saveApplicationDraft(db, P2.id, openIds[0], { period: "3주", message: "" }, t(13)); // H-03-g 지원서를 임시 저장한 파트너
  }
  if (openIds[2]) apply(P1.id, openIds[2], 2_000_000, t(12));
  // openIds[1], [3], [4]: 지원자 0명(H-06-b)

  if (set !== "기본") return db;

  // 검수 전 상태
  E.saveProjectDraft(db, C1.id, { title: "회사 소개서 PDF 디자인", category: "디자인" }, t(3)); // 임시 저장
  const review = E.saveProjectDraft(db, C1.id, project("고객 문의 챗봇 기획", "웹 개발", {}, now), t(2));
  E.submitProject(db, C1.id, review, t(2), ymd(t(2))); // 검수 중
  const supp = E.saveProjectDraft(db, C1.id, project("이벤트 페이지 퍼블리싱", "웹 개발", {}, now), t(5));
  E.submitProject(db, C1.id, supp, t(5), ymd(t(5)));
  E.reviewProject(db, OP.id, supp, "보완 요청", "업무 범위와 결과물을 더 자세히 적어 주십시오.", t(4)); // 보완 요청
  const rej = E.saveProjectDraft(db, C2.id, project("리뷰 대행 작업", "마케팅", {}, now), t(6));
  E.submitProject(db, C2.id, rej, t(6), ymd(t(6)));
  E.reviewProject(db, OP.id, rej, "반려", "플랫폼 이용 규칙에 맞지 않는 업무입니다.", t(5)); // 반려

  // 모집 마감(지원자 있음), 무지원 종료
  const closed = open(C2.id, project("설문 결과 데이터 시각화", "웹 개발", { recruitDeadline: ymd(t(-5)) }, now), t(25));
  apply(P3.id, closed, 900_000, t(22));
  apply(P1.id, closed, 1_000_000, t(21));
  E.closeRecruit(db, closed, t(10), C2.id);
  const noApp = open(C2.id, project("명함 디자인", "디자인", {}, now), t(25));
  E.closeRecruit(db, noApp, t(9), C2.id);

  // 계약 중 3개: 확정 전(H-08-c), 확정 뒤 서명 전(H-08-d), 결제 대기(H-08-b, H-09)
  const k1 = open(C1.id, project("포트폴리오 사이트 리뉴얼", "웹 개발", {}, now), t(12));
  const k1a = apply(P1.id, k1, 1_200_000, t(10));
  apply(P3.id, k1, 1_300_000, t(10));
  const k1c = E.selectApplicant(db, C1.id, k1a, t(1));
  E.editContract(db, C1.id, k1c, { dueDate: ymd(now + 28 * DAY) }, t(1));
  const k2 = open(C1.id, project("앱 아이콘 세트 제작", "디자인", {}, now), t(12));
  const k2a = apply(P2.id, k2, 800_000, t(10));
  const k2c = E.selectApplicant(db, C1.id, k2a, t(2));
  E.editContract(db, C1.id, k2c, { dueDate: ymd(now + 28 * DAY) }, t(2));
  E.confirmContract(db, C1.id, k2c, t(1));
  const k3 = open(C1.id, project("회원 관리 기능 추가 개발", "웹 개발", {}, now), t(14));
  const k3a = apply(P3.id, k3, 2_500_000, t(12));
  apply(P1.id, k3, 2_700_000, t(12));
  const k3c = E.selectApplicant(db, C1.id, k3a, t(3));
  E.editContract(db, C1.id, k3c, { dueDate: ymd(now + 28 * DAY) }, t(3));
  E.confirmContract(db, C1.id, k3c, t(2));
  E.signContract(db, C1.id, k3c, t(2));
  E.signContract(db, P3.id, k3c, t(1));

  // 진행 중 3개(진행 중, 완료 승인 대기, 분쟁), 완료 1개, 분쟁 뒤 계약 취소 1개
  const running = (title: string, cat: string, partner: string, amount: number, start: number) => {
    const p = open(C1.id, project(title, cat, {}, now), t(start + 10));
    const a = apply(partner, p, amount, t(start + 8));
    const c = E.selectApplicant(db, C1.id, a, t(start + 5));
    // 작업 마감일: 시작 4주 뒤(계약서에서 클라이언트가 정하는 값). 진행 화면과 계약서가 하이파이 그림처럼 날짜를 보인다
    E.editContract(db, C1.id, c, { dueDate: ymd(t(start) + 28 * DAY) }, t(start + 5));
    E.confirmContract(db, C1.id, c, t(start + 4));
    E.signContract(db, C1.id, c, t(start + 4));
    E.signContract(db, partner, c, t(start + 3));
    E.payContract(db, C1.id, c, t(start));
    return E.getContract(db, c);
  };
  running("관리자 페이지 화면 개발", "웹 개발", P1.id, 3_000_000, 20);
  const waiting = running("상세 페이지 배너 디자인", "디자인", P2.id, 600_000, 18);
  E.submitDeliverable(db, P2.id, waiting.id, { note: "배너 시안 3종을 전달드립니다. 확인 후 수정할 부분을 알려 주십시오.", fileNames: ["배너 시안.zip"] }, t(2)); // 완료 승인 대기
  const dispute = running("결제 연동 모듈 개발", "웹 개발", P3.id, 2_200_000, 25);
  E.fileDispute(db, C1.id, dispute.id, t(4)); // 분쟁
  const done = running("블로그 썸네일 템플릿 제작", "디자인", P2.id, 400_000, 40);
  E.submitDeliverable(db, P2.id, done.id, { note: "썸네일 템플릿 파일을 전달드립니다.", fileNames: ["썸네일 템플릿.zip"] }, t(32));
  E.approveCompletion(db, C1.id, done.id, t(30)); // 완료, 정산
  // 양쪽 리뷰 공개와 답글(H-24-a)
  E.submitReview(db, C1.id, done.id, { stars: 5, items: [5, 4, 5, 5], text: "요청한 형식에 맞게 빠르게 전달해 주셨습니다." }, t(29));
  E.submitReview(db, P2.id, done.id, { stars: 4, items: [4, 5, 4, 4], text: "요구 사항이 분명해서 작업하기 수월했습니다." }, t(28));
  E.replyToReview(db, P2.id, db.reviews.find((r) => r.authorId === C1.id && r.contractId === done.id)!.id, "좋은 평가 감사합니다.", t(27));
  const cut = running("예약 알림 메시지 기능 개발", "웹 개발", P1.id, 1_800_000, 35);
  E.fileDispute(db, C1.id, cut.id, t(20));
  E.resolveDispute(db, OP.id, cut.id, { kind: "부분 정산", ratio: 60 }, t(15)); // 분쟁 조정 결과 부분 정산(C-05), 프로젝트 취소(00 7.1 마지막 행). 리뷰 기한이 지난 계약
  // 리뷰 기한 안의 완료 계약(H-23: 양쪽 모두 아직 리뷰를 쓰지 않았다)
  const rev = running("랜딩 페이지 문구 교정", "웹 개발", P1.id, 700_000, 12);
  E.submitDeliverable(db, P1.id, rev.id, { note: "교정한 문구 파일을 전달드립니다.", fileNames: ["문구 교정본.docx"] }, t(5));
  E.approveCompletion(db, C1.id, rev.id, t(3));

  // 관심 프로젝트, 대화
  if (openIds[1]) E.toggleFavorite(db, P1.id, openIds[1]);
  if (openIds[3]) E.toggleFavorite(db, P1.id, openIds[3]);
  E.sendMessage(db, C1.id, `contract:${dispute.id}`, "결과물 일정이 늦어지고 있습니다. 진행 상황을 알려 주십시오.", t(6));
  E.sendMessage(db, P3.id, `contract:${dispute.id}`, "외부 결제사 응답이 늦어 일정이 밀렸습니다.", t(5));
  return db;
}
