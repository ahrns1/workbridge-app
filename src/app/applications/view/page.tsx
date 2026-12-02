"use client";
// H-07 지원자 상세. 정본: screens.yaml H-07(S2~S5, extra_copy, states), 05_계약_결제.md 단계 표 2~3행, 하이파이 H-07-a, b.
// 선정은 확인 상자(CP-10, TX-H07-10~13)를 거친다. 선정 확정 뒤에는 계약서 화면(H-08-c)을 연다(AQ-07 A).
// 미팅 요청은 지원자에게 N-10을 보내고 그 지원서의 대화방을 연다(확인 항목 B4-5).
// 지원서 읽기는 그 지원서의 파트너와 그 프로젝트의 클라이언트만 한다(00 8절). 파트너가 열면 행동 카드는 없다(확인 항목 B4-6).
import { ExternalLink } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Confirm, Header, Screen, Tx, t, won } from "@/components/ui";
import { DetailFrame, useConfirmFocus, useRequireLogin, useRun, type SideBtn } from "@/components/b4";
import { B4 } from "@/copy/b4";
import { useDb } from "@/data/useStore";
import { maskName } from "@/domain/display";
import * as E from "@/domain/engine";

function View() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [ask, setAsk] = useState(params.get("confirm") === "1");
  const { run, error } = useRun();
  const askRef = useConfirmFocus(ask);
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;

  const a = db.applications.find((x) => x.id === id);
  if (!a || a.status === "임시 저장") return <Blocked />;
  const p = db.projects.find((x) => x.id === a.projectId);
  if (!p) return <Blocked />;
  const isClient = me.id === p.clientId;
  if (!isClient && me.id !== a.partnerId) return <Blocked copy="TX-CM-08" />;
  const partner = db.accounts.find((x) => x.id === a.partnerId);

  // 선정은 모집 중이거나 모집 마감일 때, 제출됨 지원서에 한다(H-07 states 기본)
  const canSelect = isClient && (p.status === "모집 중" || p.status === "모집 마감") && a.status === "제출됨";
  const open = ask && canSelect;
  const select = () => {
    setAsk(false);
    run((x, now) => E.selectApplicant(x, me.id, a.id, now), (cid) => router.push(ROUTES.contract(cid)));
  };
  const meet = () => run((x, now) => E.requestMeeting(x, me.id, a.id, now), () => router.push(ROUTES.chat({ application: a.id })));

  const buttons: SideBtn[] = canSelect
    ? [
        { key: "select", kind: "p", copy: "TX-H07-07", onClick: () => setAsk(true), testId: "select" },
        { key: "meet", kind: "s", copy: "TX-H07-08", onClick: meet, testId: "meet" },
      ]
    : [];
  const notes = isClient && !canSelect ? <p className="note" data-copy="TX-H07-09" data-testid="select-note">{t("TX-H07-09")}</p> : undefined;
  const files = a.portfolioNames;

  return (
    <DetailFrame
      section="S5"
      top={
        <>
          {error}
          {open && (
            <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(false); }}>
              <Confirm label="선정 확인" title={<Tx id="TX-H07-10" />} body={<Tx id="TX-H07-11" />}>
                <Btn kind="p" copy="TX-H07-12" wide onClick={select} testId="confirm-ok" />
                <Btn kind="s" copy="TX-H07-13" wide onClick={() => setAsk(false)} testId="confirm-back" />
              </Confirm>
            </div>
          )}
        </>
      }
      buttons={buttons}
      notes={notes}
      main={
        <>
          <section className="sec" data-section="S2">
            {isClient && <Btn kind="g" copy="TX-H07-01" href={ROUTES.applicants(p.id)} testId="to-list" />}
            <div className="sumrow">
              <h2 className="t-h1" data-testid="applicant-name">{maskName(partner?.name ?? "")}</h2>
              {a.status === "제출됨" ? <Badge status="제출됨" copy="TX-H07-02" /> : <Badge status={a.status} prefix="지원" />}
              <span className="ph meta">{partner?.profile.category}</span>
            </div>
          </section>
          <section className="sec" data-section="S3">
            <div className="card">
              <dl className="kvs c2">
                <div className="kv"><dt data-copy="TX-H07-03">{t("TX-H07-03")}</dt><dd>{a.proposedAmount != null ? won(a.proposedAmount) : B4.noDate}</dd></div>
                <div className="kv"><dt data-copy="TX-H07-04">{t("TX-H07-04")}</dt><dd>{a.period}</dd></div>
              </dl>
              <h3 className="t-h3" data-copy="TX-H07-05">{t("TX-H07-05")}</h3>
              <p>{a.message}</p>
            </div>
          </section>
          {files.length > 0 && (
            <section className="sec" data-section="S4">
              <h3 className="t-h3" data-copy="TX-H07-06">{t("TX-H07-06")}</h3>
              <div className="g2">
                {files.map((f) => (
                  <div key={f} className="card pf" data-testid="portfolio-card">
                    <div className="img-ph" aria-hidden="true" />
                    <p className="strong">{f}</p>
                    <a className="alink" href="https://example.com" target="_blank" rel="noopener noreferrer">https://example.com<ExternalLink className="ic" aria-hidden="true" /></a>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      }
    />
  );
}

export default function ApplicationViewPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
