"use client";
// 부품 확인 페이지(묶음 0). 하이파이 부품 시트(components.html)와 나란히 보고 대조한다.
import { useState } from "react";
import {
  Actions, AmountTable, Badge, Band, Btn, Choices, Confirm, Empty, Field, Header, Pending, Preparing, RiskBox, Steps, Timeline, Tx, won,
} from "@/components/ui";

const STATUSES = [
  "모집 중", "진행 중", "검수 중", "보완 요청", "모집 마감", "계약 중", "제출됨", "선정", "서명 대기", "결제 대기", "완료 승인 대기",
  "완료", "계약 성립", "분쟁", "임시 저장", "반려", "무지원 종료", "프로젝트 취소", "계약 불성립", "미선정", "지원 취소", "지원 종료", "계약 취소",
];

export default function ComponentsPage() {
  const [pick, setPick] = useState<"fixed" | "range">("fixed");
  return (
    <>
      <Header kind="client" unread={2} />
      <main className="wrap pg stack">
        <h1 className="t-h1">부품 확인(묶음 0)</h1>

        <section className="sec"><h2 className="t-h2">CP-01 버튼</h2>
          <div className="badges">
            <Btn kind="p">지원하기</Btn><Btn kind="s">관심 프로젝트로 저장</Btn><Btn kind="g">프로젝트 상세 보기</Btn><Btn kind="d">계약 취소</Btn>
            <Btn kind="p" busy>지원하기</Btn>
          </div>
        </section>

        <section className="sec"><h2 className="t-h2">CP-02 상태 표지(디자인가이드 5.1 전체)</h2>
          <div className="badges">{STATUSES.map((s) => <Badge key={s} status={s} />)}<Badge status="제출됨" prefix="내 지원" /></div>
        </section>

        <section className="sec"><h2 className="t-h2">CP-03 계약 진행 타임라인</h2>
          <RiskBox><strong>운영자가 분쟁을 조정하고 있습니다. 예치금 지급을 멈췄습니다.</strong></RiskBox>
          <Timeline current="결제 대기" items={{ "결제 대기": <>결제 기한 <Pending id="기한" /></> }} />
        </section>

        <section className="sec"><h2 className="t-h2">CP-04 단계 표시기</h2>
          <Steps names={["기본 정보", "상세 내용", "조건"]} current={2} label="등록 단계" />
        </section>

        <section className="sec"><h2 className="t-h2">CP-05 입력칸, CP-06 선택 카드</h2>
          <Field id="f1" label="제목"><input id="f1" className="in" defaultValue="쇼핑몰 상품 상세 페이지 개편" /></Field>
          <Field id="f2" label="업무 설명" error="TX-CM-04"><textarea id="f2" className="in is-err" aria-invalid="true" aria-describedby="f2-e" /></Field>
          <Choices name="budget" value={pick} onChange={setPick} options={[{ value: "fixed", label: "고정 금액" }, { value: "range", label: "금액 범위" }]} />
        </section>

        <section className="sec"><h2 className="t-h2">CP-08 고정 행동 영역, CP-10 확인 상자</h2>
          <Actions note="대금은 결제 뒤 플랫폼이 예치하고, 결과물 확인 뒤 정산합니다."><Btn kind="p" wide>지원자 목록</Btn><Btn kind="d" wide>프로젝트 취소</Btn></Actions>
          <Confirm label="선정 확인" title="이 지원자를 선정합니까?" body="선정하면 모집이 끝나고 계약서 초안이 만들어집니다."><Btn kind="p" wide>선정 확정</Btn><Btn kind="s" wide>돌아가기</Btn></Confirm>
        </section>

        <section className="sec"><h2 className="t-h2">CP-09 안내 띠</h2>
          <Band text={<Tx id="TX-CM-06" />} action={<Btn kind="s" href="/projects/">프로젝트 찾기</Btn>} onClose={() => undefined} />
        </section>

        <section className="sec"><h2 className="t-h2">CP-11 금액 표, CP-14 미확정 표지</h2>
          <AmountTable rows={[{ label: "계약 금액", value: won(1_500_000) }, { label: "수수료", value: <Pending id="O-05" /> }, { label: "결제 금액", value: <Pending id="D-01" />, total: true }]} />
        </section>

        <section className="sec"><h2 className="t-h2">CP-12 빈 화면, 준비 중 안내</h2>
          <Empty title="지금 모집 중인 프로젝트가 없습니다." />
          <Preparing what="분쟁 상세" />
        </section>
      </main>
    </>
  );
}
