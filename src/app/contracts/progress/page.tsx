"use client";
// H-10 프로젝트 진행 화면. 정본: screens.yaml H-10(S2~S6, extra_copy, states, drawn 7개), 05_계약_결제.md 단계 표 8행, 하이파이 H-10-a~g.
// 결과물 제출, 완료 승인, 분쟁 접수, 합의 취소 요청은 이번 묶음에서 "준비 중"이다(개발 참고 9절). 그림은 예시 데이터로 보인다.
// 진행 화면을 여는 계약 상태: 진행 중, 완료 승인 대기, 분쟁, 완료, 계약 취소(C-04, C-05, C-06). 그 밖의 취소와 서명 대기, 결제 대기는 계약서 화면이 받는다.
import { Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Band, Blocked, Header, Screen, RiskBox, Btn, t, Tx } from "@/components/ui";
import { ContractTimeline, DetailFrame, useRequireLogin, type SideBtn } from "@/components/b4";
import { B3 } from "@/copy/b3";
import { B4 } from "@/copy/b4";
import { useDb } from "@/data/useStore";
import { fill, num } from "@/domain/display";

function View() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [later, setLater] = useState(false);
  useRequireLogin(ready, !!me);

  const c = db?.contracts.find((x) => x.id === id);
  const redirect = !!c && (c.status === "서명 대기" || c.status === "결제 대기" || (c.status === "계약 취소" && !["C-04", "C-05", "C-06"].includes(c.cancelType ?? "")));
  useEffect(() => {
    if (redirect && c && me && (me.id === c.clientId || me.id === c.partnerId)) router.replace(ROUTES.contract(c.id));
  }, [redirect, c, me, router]);

  if (!ready || !db || !me) return <main className="wrap pg" />;
  if (!c) return <Blocked />;
  if (me.id !== c.clientId && me.id !== c.partnerId) return <Blocked copy="TX-CM-09" />;
  if (redirect) return <main className="wrap pg" />;
  const p = db.projects.find((x) => x.id === c.projectId);
  const isClient = me.id === c.clientId;
  const st = c.status;
  const disputed = st === "분쟁";
  const cancelled = st === "계약 취소";
  const amount = num(c.terms.amount ?? 0);

  // S3 대금 상자 글(H-10 states 기본): 상태마다 다르다
  const money =
    st === "완료" ? <Tx id="TX-H10-19" />
    : cancelled ? (c.cancelType === "C-05" ? <Tx id="TX-H10-21" /> : c.cancelType === "C-06" ? <Tx id="TX-H10-22" /> : <span data-testid="mutual-money">{B4.mutualCancelMoney}</span>)
    : <span data-copy="TX-H10-04">{fill(t("TX-H10-04"), amount)}</span>;
  const disputeLink = cancelled && (c.cancelType === "C-05" || c.cancelType === "C-06");

  // S5 행동 카드
  const chat: SideBtn = { key: "chat", kind: "s", copy: "TX-H10-06", href: ROUTES.chat({ contract: c.id }), testId: "open-chat" };
  const buttons: SideBtn[] = [];
  let head: React.ReactNode = null;
  if (disputed) {
    head = <p className="note" data-copy="TX-H10-13">{t("TX-H10-13")}</p>;
    buttons.push(chat);
  } else if (!isClient && st === "진행 중") {
    buttons.push({ key: "submit", kind: "p", copy: "TX-H10-05", onClick: () => setLater(true), testId: "submit-deliverable" }, chat);
  } else if (isClient && st === "완료 승인 대기") {
    buttons.push({ key: "review", kind: "p", copy: "TX-H10-17", href: ROUTES.deliverable(c.id), testId: "review-deliverable" }, chat);
  } else buttons.push(chat);

  // S6 그 밖의 행동
  const s6 = (st === "진행 중" || st === "완료 승인 대기" || disputed) && (
    <section className="sec" data-section="S6">
      <p className="note" data-copy={disputed ? "TX-H10-18" : "TX-H10-09"}>{t(disputed ? "TX-H10-18" : "TX-H10-09")}</p>
      <div className="frow">
        <Btn kind="s" copy="TX-H10-07" onClick={() => setLater(true)} testId="mutual-cancel" />
        {!disputed && <Btn kind="d" copy="TX-H10-08" onClick={() => setLater(true)} testId="dispute" />}
      </div>
    </section>
  );

  return (
    <DetailFrame
      section="S5"
      top={later && <Band testId="later-note" text={B4.later} onClose={() => setLater(false)} />}
      buttons={buttons}
      head={head}
      main={
        <>
          <section className="sec" data-section="S2">
            <h2 className="t-h1" data-testid="project-title">{p?.title}</h2>
            <div className="badges">
              {st === "진행 중" && <Badge status="진행 중" copy="TX-H10-01" />}
              {disputed && <><Badge status="진행 중" copy="TX-H10-01" /><Badge status="분쟁" copy="TX-H10-10" /></>}
              {st === "완료 승인 대기" && <Badge status="완료 승인 대기" copy="TX-H08-08" />}
              {st === "완료" && <Badge status="완료" copy="TX-H08-09" />}
              {cancelled && <Badge status="계약 취소" copy="TX-H10-20" />}
            </div>
            <dl className="kvs c1"><div className="kv"><dt data-copy="TX-H10-02">{t("TX-H10-02")}</dt><dd>{c.terms.dueDate || B3.noDate}</dd></div></dl>
          </section>
          <section className="sec" data-section="S3">
            <div className="box b-info" data-testid="money-box">
              <Info className="ic" aria-hidden="true" />
              <div className="box-b">
                <p className="lab" data-copy="TX-H10-03">{t("TX-H10-03")}</p>
                <p className="strong">{money}</p>
                {disputeLink && <div><Btn kind="p" copy="TX-H10-12" href={ROUTES.dispute(c.id)} testId="dispute-detail" /></div>}
              </div>
            </div>
          </section>
          {!cancelled && (
            <section className="sec" data-section="S4">
              {disputed && (
                <RiskBox>
                  <p className="strong" data-copy="TX-H10-11">{t("TX-H10-11")}</p>
                  <div><Btn kind="p" copy="TX-H10-12" href={ROUTES.dispute(c.id)} testId="dispute-detail" /></div>
                </RiskBox>
              )}
              <div className="card"><ContractTimeline c={c} db={db} /></div>
            </section>
          )}
          {s6}
        </>
      }
    />
  );
}

export default function ProgressPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
