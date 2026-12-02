"use client";
// H-20 결과물 확인 화면은 개발 묶음 5에서 만듭니다. 그때까지 알림(N-21, N-23)과 H-10의 "결과물 확인"이 이 안내를 연다.
import { PreparingPage } from "@/components/ui";

export default function Page() {
  return <PreparingPage what="결과물 확인" bundle={5} />;
}
