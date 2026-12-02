// 운영자 대기 목록(순수 함수). 정본: 하이파이 모델 screens3.yaml(H-31~H-34), 00 6절 117~120행.
// 대기 목록 화면은 하이파이에 그림이 없다(D3-02 가). 이번 판은 각 운영자 화면을 id 없이 열면 대기 목록을 보인다(확인 항목 B6-1).

import type { Contract, Db, Message, Project, Review } from "./types";

/** 등록 검수 대기: 검수 중 프로젝트, 오래된 것부터 */
export const pendingReviews = (db: Db): Project[] =>
  db.projects.filter((p) => p.status === "검수 중").sort((a, b) => a.updatedAt - b.updatedAt || a.id.localeCompare(b.id));

/** 분쟁 조정 대기: 분쟁 상태 계약, 접수가 오래된 것부터 */
export const pendingDisputes = (db: Db): Contract[] =>
  db.contracts.filter((c) => c.status === "분쟁").sort((a, b) => (a.dispute?.at ?? 0) - (b.dispute?.at ?? 0) || a.id.localeCompare(b.id));

/** 리뷰 신고 검토 대기: 신고되고 아직 판정하지 않은 리뷰 */
export const pendingReviewReports = (db: Db): Review[] =>
  db.reviews.filter((r) => r.reported).sort((a, b) => (a.publishedAt ?? 0) - (b.publishedAt ?? 0) || a.id.localeCompare(b.id));

/** 메시지 신고 검토 대기: 신고되고 아직 처리하지 않은 메시지 */
export const pendingMessageReports = (db: Db): Message[] =>
  db.messages.filter((m) => m.reported).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
