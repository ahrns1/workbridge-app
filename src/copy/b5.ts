// 묶음 5 이번 판 전용 글. 하이파이 모델에 글이 없는 곳에만 쓴다(확인 항목 B5-n, 인계 문서 표).
// 하이파이에 글이 생기면 문구 ID로 바꾸고 이 파일에서 지운다.

export const B5 = {
  // B5-2: 결과물 제출 입력(H-10 파트너, 모델은 "결과물 제출 입력은 2차에서 정한다"만 적음)
  submitTitle: "결과물 제출",
  noteLabel: "결과물 설명",
  noteEmpty: "결과물 설명을 입력하십시오.",
  fileLabel: "결과물 파일",
  fileHelp: "파일 내용은 저장하지 않고 이름만 남깁니다.",
  fileBad: "이 파일은 올릴 수 없습니다. 형식이나 크기를 확인하십시오.",
  fileRemove: "빼기",
  fileButton: "파일 선택",
  submitSend: "결과물 제출 보내기",
  submitBack: "취소",
  submitted: "결과물을 제출했습니다. 클라이언트가 확인할 때까지 기다리십시오.",
  // B5-3: 결과물 확인(H-20) 수정 요청 횟수 줄과 비어 있는 결과물 줄
  revisionCount: "요청 {n}회",
  noFiles: "첨부 파일 없음",
  // B5-4: 결과물 수정 요청 확인(H-20은 모델에 확인 문구가 없다. 되돌릴 수 없는 동작이라 확인 상자를 둔다)
  revisionAsk: "결과물 수정을 요청합니까? 계약은 진행 중으로 돌아가고 파트너에게 알립니다.",
  revisionOk: "수정 요청 확정",
  // B5-5: 합의 취소 요청(C-04). 모델은 버튼 TX-H10-07만 있고 확인 문구와 상대 쪽 응답이 없다
  mutualAsk: "합의 취소를 요청합니까? 상대가 동의하면 계약이 취소되고 아래 비율로 정산과 환불을 합니다.",
  // B7-1: 합의 취소 정산 비율. 정본 05는 "합의한 비율로 정산과 환불"만 정했다. 값은 파트너 몫의 퍼센트(0~100). 기준은 [미확정]
  mutualRatioLabel: "파트너 정산 비율(%)",
  mutualRatioHelp: "0~100 사이 정수입니다. 0이면 전액 환불, 100이면 전액 정산입니다.",
  mutualRatioErr: "0부터 100 사이의 정수를 입력하십시오.",
  mutualRatioSplit: "정산 {r}%, 환불 {f}%",
  mutualTheirsRatio: "요청한 비율: 정산 {r}%, 환불 {f}%",
  mutualOk: "합의 취소 요청 보내기",
  mutualMine: "합의 취소를 요청했습니다. 상대의 답을 기다립니다.",
  mutualTheirs: "상대가 합의 취소를 요청했습니다. 동의하면 계약이 취소됩니다.",
  mutualAgree: "합의 취소에 동의",
  mutualRefuse: "거절",
  mutualAgreeAsk: "합의 취소에 동의합니까? 동의하면 계약이 취소되고 요청한 비율로 정산과 환불을 합니다.",
  mutualAgreeOk: "동의 확정",
  back: "돌아가기",
  // B5-6: 정산 내역의 지급 계좌(실제 계좌를 받지 않는다)
  account: "테스트 계좌 ***-****-1234",
  // B5-7: 정산 내역 금액 줄 이름(모델은 "[금액]원" 자리표시)
  // B5-8: 리뷰 제출 확인(H-23은 모델에 확인 문구가 없다. TX-H23-07을 제목으로 쓴다)
  reviewOk: "제출 확정",
  reviewPii: "후기에 개인정보나 욕설로 보이는 글이 있습니다. 고치거나 그대로 제출하십시오.",
  reviewStarsLabel: "별점",
  reviewScope: "리뷰 대상",
  // B5-9: 받은 리뷰(H-24) 평점 글과 답글 입력
  rating: "{avg}점 ({n}건)",
  reviewReplyLabel: "답글",
  reviewReplySend: "답글 보내기",
  reviewReplyEmpty: "답글을 입력하십시오.",
  reviewReported: "신고를 접수했습니다. 운영자가 확인합니다.",
  // B5-10: 알림 설정 저장 오류 문구는 TX-CM-04를 쓴다
} as const;

/** 리뷰 후기의 욕설과 개인정보 검사에 쓰는 낱말(시험용 짧은 목록, 확인 항목 B5-8) */
export const PROFANITY = ["씨발", "시발", "병신", "개새끼", "좆"] as const;
