"use client";
// H-21 분쟁 상세. 정본: screens2.yaml H-21(S2~S4, extra_copy, states, drawn a, b), 05_계약_결제.md 예외 "당사자가 분쟁을 접수한다", 하이파이 H-21-a, H-21-b.
// 계약 당사자만 연다. 자료 제출 칸은 그리지 않는다(D2-09 가). 분쟁 기준과 자료는 하이파이 미확정 표지를 그대로 보인다.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { ROUTES } from "@/app/routes";
import { Info } from "lucide-react";
import { Badge, Blocked, Btn, Header, Pending, Screen, t } from "@/components/ui";
import { DetailFrame, useRequireLogin } from "@/components/b4";
import { B4 } from "@/copy/b4";
import { useDb } from "@/data/useStore";
import { maskName, ymd } from "@/domain/display";

function ToProgress({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(ROUTES.progress(id)); }, [id, router]);
  return <main className="wrap pg" />;
}

const RESULT_COPY = { "재개": "TX-H21-09", "부분 정산": "TX-H21-10", "전액 환불": "TX-H21-11" } as const;

function View() {
  const id = useSearchParams().get("id") ?? "";
  const { db, me, ready } = useDb();
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;
  const c = db.contracts.find((x) => x.id === id);
  if (!c) return <Blocked />;
  if (me.id !== c.clientId && me.id !== c.partnerId) return <Blocked copy="TX-CM-09" />;
  // 분쟁이 접수된 뒤에 연다(states 빈 화면)
  if (!c.dispute) return <ToProgress id={c.id} />;
  const d = c.dispute;
  const p = db.projects.find((x) => x.id === c.projectId);
  const by = db.accounts.find((a) => a.id === d.by);
  const result = d.result;

  const badge = c.status === "분쟁" ? <Badge status="분쟁" copy="TX-H21-03" />
    : c.status === "계약 취소" ? <Badge status="계약 취소" copy="TX-H21-12" />
    : <Badge status="진행 중" copy="TX-H10-01" />;

  return (
    <DetailFrame
      section="S4"
      buttons={[]}
      headCardMo
      head={
        <>
          <h3 className="t-h3" data-copy="TX-H21-07">{t("TX-H21-07")}</h3>
          <Pending id="분쟁 자료" />
        </>
      }
      main={
        <>
          <section className="sec" data-section="S2">
            <Btn kind="g" copy="TX-H21-01" href={ROUTES.progress(c.id)} testId="to-progress" />
            <h2 className="t-h1" data-copy="TX-H21-02">{t("TX-H21-02")}</h2>
            <div className="sumrow">{badge}<span className="strong" data-testid="project-title">{p?.title}</span></div>
            <dl className="kvs c2">
              <div className="kv"><dt data-copy="TX-H21-04">{t("TX-H21-04")}</dt><dd>{ymd(d.at)}</dd></div>
              <div className="kv"><dt data-copy="TX-H21-05">{t("TX-H21-05")}</dt><dd>{maskName(by?.name ?? "")}</dd></div>
            </dl>
          </section>
          <section className="sec" data-section="S3">
            {result ? (
              <div className="card" data-testid="dispute-result" data-result={result.kind}>
                <h3 className="t-h3" data-copy="TX-H21-08">{t("TX-H21-08")}</h3>
                {result.kind === "합의 취소"
                  ? <p>{B4.mutualCancelMoney}</p>
                  : <p data-copy={RESULT_COPY[result.kind]}>{t(RESULT_COPY[result.kind])}</p>}
              </div>
            ) : (
              <div className="box b-info" role="status" data-testid="dispute-open">
                <Info className="ic" aria-hidden="true" />
                <div className="box-b">
                  <p className="strong" data-copy="TX-H21-06">{t("TX-H21-06")}</p>
                  <div><Pending id="분쟁 기준" /></div>
                </div>
              </div>
            )}
          </section>
        </>
      }
    />
  );
}

export default function DisputePage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
