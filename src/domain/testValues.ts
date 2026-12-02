// 시험용 값, 정책 아님.
// 기획에서 미확정인 값(기한, 수수료)을 시각 이동 시험에 쓰려고 둔 값이다(개발 참고 4절, 사용자 결정 S2 가, 2026-12-02).
// 화면과 알림 글에는 이 숫자를 쓰지 않는다. 화면에는 하이파이의 미확정 표지([미확정 기한], [미확정 O-05])를 둔다.

const DAY = 24 * 60 * 60 * 1000;

export const TEST_VALUES = {
  /** 서명 기한: 선정 시각부터 */
  signDeadlineMs: 7 * DAY,
  /** 결제 기한: 양측 서명이 끝난 시각부터 */
  paymentDeadlineMs: 3 * DAY,
  /** 수수료: 0원 */
  feeRate: 0,
  /** 인증 메일과 비밀번호 재설정 메일의 유효 기간 */
  mailValidMs: 1 * DAY,
  /** 메일 다시 보내기 간격(01 예외 2행, 비밀번호 찾기 절 예외 2행) */
  resendGapMs: 60 * 1000,
  /** 지원 메시지 최대 글자 수(모델 TX-H05-10의 [최대 글자 수] 자리, 확인 항목 B3-5) */
  messageMaxChars: 1000,
  /** 참고 파일 허용 형식과 크기(02 단계 표 2행의 형식과 크기 확인, 값은 문서에 없음, 확인 항목 B3-7). 파일 내용은 저장하지 않고 이름만 남긴다 */
  fileExts: ["pdf", "png", "jpg", "jpeg", "zip", "docx"],
  fileMaxBytes: 5 * 1024 * 1024,
} as const;

export const TEST_VALUES_LABEL = "시험용 값: 정책 아님";
