// 기록 형식과 상태 낱말.
// 상태 낱말은 기획 저장소 00_유저플로우_개요.md 7절의 낱말을 그대로 쓴다(00 R-06).

export type Role = "client" | "partner" | "operator";

export type ProjectStatus =
  | "임시 저장" | "검수 중" | "보완 요청" | "반려" | "모집 중" | "모집 마감"
  | "무지원 종료" | "계약 중" | "진행 중" | "완료" | "프로젝트 취소";

export type ApplicationStatus =
  | "임시 저장" | "제출됨" | "선정" | "계약 성립" | "계약 불성립" | "미선정" | "지원 취소" | "지원 종료";

export type ContractStatus = "서명 대기" | "결제 대기" | "진행 중" | "완료 승인 대기" | "분쟁" | "완료" | "계약 취소";

/** 취소 종류(05 문서 "취소 종류") */
export type CancelType = "C-01" | "C-02" | "C-03" | "C-04" | "C-05" | "C-06" | "C-07";

export interface Account {
  id: string;
  email: string;
  name: string;
  role: Role;
  emailVerified: boolean;
  socialLinked: boolean;
  profile: { category: string; skills: string[]; portfolioNames: string[] };
  createdAt: number;
  /** 약관 동의 기록(01 단계 4행): 필수 동의 시각과 선택 약관(마케팅 수신) */
  consent?: { termsAt: number; marketing: boolean };
  /** 알림 설정(H-26). 없으면 일반 알림은 켜짐, 마케팅 알림은 마케팅 수신 동의를 따른다(04 중요도 규칙) */
  notifPrefs?: { general: boolean; marketing: boolean };
}

export interface Budget {
  kind: "fixed" | "range" | "none";
  min?: number;
  max?: number;
}

export interface Project {
  id: string;
  clientId: string;
  status: ProjectStatus;
  title: string;
  category: string;
  workType: "외주" | "상주" | "";
  description: string;
  skills: string[];
  fileNames: string[];
  budget: Budget;
  period: string;
  workMode: string;
  /** 모집 마감일 YYYY-MM-DD(고정 날짜, 00 R-08) */
  recruitDeadline: string;
  reviewNote: string;
  createdAt: number;
  updatedAt: number;
}

export interface Application {
  id: string;
  projectId: string;
  partnerId: string;
  status: ApplicationStatus;
  proposedAmount: number | null;
  period: string;
  message: string;
  portfolioNames: string[];
  submittedAt: number | null;
  updatedAt: number;
}

export interface ContractTerms {
  scope: string;
  amount: number | null;
  period: string;
  deliverables: string;
  dueDate: string;
  payMethod: "일괄";
}

export interface Contract {
  id: string;
  projectId: string;
  applicationId: string;
  clientId: string;
  partnerId: string;
  status: ContractStatus;
  terms: ContractTerms;
  /** 선정 시각. 서명 기한은 이때부터 센다(05 참고, 00 R-08) */
  createdAt: number;
  clientConfirmedAt: number | null;
  clientSignedAt: number | null;
  partnerSignedAt: number | null;
  /** 양측 서명이 끝난 시각. 결제 기한은 이때부터 센다 */
  bothSignedAt: number | null;
  changeRequests: { at: number; text: string }[];
  cancelType: CancelType | null;
  history: { at: number; event: string }[];
  /** 제출한 결과물(05 단계 9행). 마지막 것이 지금 확인할 결과물이다. 파일 내용은 저장하지 않고 이름만 남긴다 */
  deliverables?: { at: number; note: string; fileNames: string[] }[];
  /** 결과물 수정 요청 횟수(H-20) */
  revisionCount?: number;
  /** 자동 완료 승인 예고(N-23)를 이미 보냈는지 */
  autoWarned?: boolean;
  /** 확인 기한이 지나 자동으로 완료 승인했는지(H-20-c) */
  autoApproved?: boolean;
  /** 분쟁 기록(H-21). result는 운영자 조정 결과 또는 합의 취소 */
  dispute?: { by: string; at: number; from: "진행 중" | "완료 승인 대기"; result?: { kind: "재개" | "부분 정산" | "전액 환불" | "합의 취소"; at: number; ratio?: number } };
  /** 합의 취소(C-04) 요청. ratio는 파트너 몫 비율(0~100). 상대가 동의하면 그 비율로 정산하고 계약 취소. ratio가 없는 옛 요청은 정산 없이 취소 */
  mutualCancel?: { by: string; at: number; ratio?: number } | null;
  /** 분쟁 재개로 완료 승인 대기로 돌아온 시각. 확인 기한은 이 시각부터 다시 센다(결과물 제출 시각보다 늦을 때) */
  confirmFromAt?: number;
  /** 계약이 완료 또는 계약 취소(C-04, C-05, C-06)가 된 시각. 리뷰 기한은 이때부터 센다(06 참고, 00 R-08) */
  endedAt?: number | null;
}

export interface Payment {
  id: string;
  contractId: string;
  amount: number;
  result: "성공" | "실패";
  at: number;
}

/** 정산 기록(05 단계 11행). 지급 계좌는 받지 않는다(개발 참고 3절). */
export interface Settlement {
  id: string;
  contractId: string;
  partnerId: string;
  /** 계약 금액 */
  amount: number;
  fee: number;
  /** 파트너에게 지급하는 금액(수수료를 뺀 값) */
  payout: number;
  kind: "완료" | "C-04" | "C-05";
  at: number;
}

/** 리뷰(06). 공개 전에는 상대에게 보이지 않는다. */
export interface Review {
  id: string;
  contractId: string;
  authorId: string;
  /** 리뷰 대상(상대 당사자) */
  targetId: string;
  stars: number;
  /** 역할별 평가 항목 4개의 별점 */
  items: number[];
  text: string;
  createdAt: number;
  publishedAt: number | null;
  /** 리뷰 대상이 신고했고 운영자 검토 전인지 */
  reported: boolean;
  /** 운영자가 위반으로 판정해 가렸는지 */
  hidden: boolean;
  reply?: { text: string; at: number };
}

export interface Notification {
  id: string;
  userId: string;
  /** 04 문서의 이벤트 ID(N-nn) */
  eventId: string;
  targetType: "project" | "application" | "contract" | "account";
  targetId: string;
  createdAt: number;
  readAt: number | null;
}

export interface Message {
  id: string;
  /** 대화방 열쇠: "contract:<id>" 또는 "application:<id>" */
  thread: string;
  senderId: string;
  body: string;
  createdAt: number;
  reported: boolean;
  /** 신고한 사람(묶음 6부터 기록한다. 없으면 보낸 사람의 상대 당사자로 본다) */
  reportedBy?: string;
  /** 운영자가 신고를 처리 완료로 기록했을 때(H-34). 처리 종류는 문서에 없어 기록만 남긴다 */
  handled?: { by: string; at: number };
}

export interface TestMail {
  id: string;
  to: string;
  kind: "인증 메일" | "비밀번호 재설정";
  token: string;
  createdAt: number;
  expiresAt: number;
  /** 링크를 쓴 시각. 쓴 링크는 다시 쓰지 못한다(01 비밀번호 찾기 절 단계 4행) */
  usedAt?: number;
  /** 가입 뒤 돌아갈 곳(로그인 유도의 복귀 의도, O-07). 인증 메일 링크를 거쳐도 잃지 않게 메일에 둔다 */
  next?: string;
}

export interface Db {
  schemaVersion: number;
  seq: number;
  accounts: Account[];
  projects: Project[];
  applications: Application[];
  contracts: Contract[];
  payments: Payment[];
  settlements: Settlement[];
  reviews: Review[];
  notifications: Notification[];
  messages: Message[];
  favorites: { partnerId: string; projectId: string }[];
  mails: TestMail[];
  /** 같은 요청 두 번 처리 방지(00 R-05): 요청 키와 첫 결과 */
  requestKeys: Record<string, string>;
  /** 다음 모의 결제를 실패로 처리할지(테스트 도구) */
  nextPaymentFails: boolean;
}

export class DomainError extends Error {
  constructor(public code: "NOT_FOUND" | "FORBIDDEN" | "BAD_STATE" | "INVALID" | "DUPLICATE_EMAIL", message: string) {
    super(message);
    this.name = "DomainError";
  }
}
