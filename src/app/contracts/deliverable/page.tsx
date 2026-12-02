"use client";
// H-20 결과물 확인 화면. 정본: screens2.yaml H-20(S2, S3, extra_copy, states, drawn a~c), 05_계약_결제.md 단계 표 10행과 예외 9행, 하이파이 H-20-a~c.
// 클라이언트만 연다. 완료 승인은 확인 상자(CP-10)를 거친다(개발 참고 10절). 결과물 수정 요청은 모델에 확인 문구가 없어 이번 판 전용 글로 확인 상자를 둔다(확인 항목 B5-4).
// 확인 기한과 수정 횟수는 하이파이 미확정 표지를 그대로 보인다(숫자를 지어내지 않는다, 개발 참고 12절 S2).
import { Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Confirm, Header, Pending, Screen, Tx, t } from "@/components/ui";
import { DetailFrame, useConfirmFocus, useRequireLogin, useRun, type SideBtn } from "@/components/b4";
import { B3 } from "@/copy/b3";
import { B5 } from "@/copy/b5";
import { useDb } from "@/data/useStore";
import { ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { DAY_MS, TEST_VALUES } from "@/domain/testValues";

type Ask = "approve" | "revise";

function ToProgress({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(ROUTES.progress(id)); }, [id, router]);
  return <main className="wrap pg" />;
}

function View() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [ask, setAsk] = useState<Ask | null>(params.get("confirm") === "1" ? "approve" : null);
  const [done, setDone] = useState(false);
  const { run, error } = useRun();
  const askRef = useConfirmFocus(ask);
  useRequireLogin(ready, !!me);

  if (!ready || !db || !me || done) return <main className="wrap pg" />;
  const c = db.contracts.find((x) => x.id === id);
  if (!c) return <Blocked />;
  if (me.id !== c.clientId) return <Blocked copy="TX-CM-08" />;
  // 결과물이 제출된 뒤에 연다(states 빈 화면). 확인 기한이 지나 자동 완료 승인을 했으면 그 안내(H-20-c)를 보인다. 그 밖의 상태는 진행 화면이 받는다.
  const auto = c.status === "완료" && c.autoApproved === true;
  if (c.status !== "완료 승인 대기" && !auto) return <ToProgress id={c.id} />;
  const p = db.projects.find((x) => x.id === c.projectId);
  const last = c.deliverables?.at(-1);
  const goProgress = () => { setDone(true); router.push(ROUTES.progress(c.id)); };

  const doAsk = () => {
    const a = ask;
    setAsk(null);
    // 같은 요청 두 번은 한 번만 처리한다(R-05)
    if (a === "approve") run((x, now) => E.approveCompletion(x, me.id, c.id, now, `approve:${c.id}`), goProgress);
    else if (a === "revise") run((x, now) => E.requestRevision(x, me.id, c.id, now), goProgress);
  };

  const buttons: SideBtn[] = auto ? [] : [
    { key: "approve", kind: "p", copy: "TX-H20-08", onClick: () => setAsk("approve"), testId: "approve" },
    { key: "revise", kind: "s", copy: "TX-H20-09", onClick: () => setAsk("revise"), testId: "revise" },
  ];
  const head = (
    <>
      <dl className="kvs c1">
        <div className="kv"><dt data-copy="TX-H20-05">{t("TX-H20-05")}</dt><dd data-testid="confirm-due">{(() => { const due = E.confirmDueAt(c); return due === undefined ? "-" : B5.confirmDue.replace("{date}", ymd(due)).replace("{n}", String(TEST_VALUES.confirmDeadlineMs / DAY_MS)); })()}</dd></div>
        <div className="kv"><dt data-copy="TX-H20-07">{t("TX-H20-07")}</dt><dd><Pending id="수정 횟수" /> <span data-testid="revision-count" data-copy="TX-H20-16">{t("TX-H20-16").replace("[횟수]", String(c.revisionCount ?? 0))}</span></dd></div>
      </dl>
      {auto
        ? <div className="box b-info" role="status" data-testid="auto-approved"><Info className="ic" aria-hidden="true" /><div className="box-b"><p data-copy="TX-H20-14">{t("TX-H20-14")}</p></div></div>
        : <p className="note" data-copy="TX-H20-06">{t("TX-H20-06")}</p>}
    </>
  );

  const askBox = ask && !auto && (
    <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
      {ask === "approve" ? (
        <Confirm label="완료 승인 확인" title={<Tx id="TX-H20-10" />} body={<Tx id="TX-H20-11" />}>
          <Btn kind="p" copy="TX-H20-12" wide onClick={doAsk} testId="confirm-ok" />
          <Btn kind="s" copy="TX-H20-13" wide onClick={() => setAsk(null)} testId="confirm-back" />
        </Confirm>
      ) : (
        <Confirm label="결과물 수정 요청 확인" title={B5.revisionAsk}>
          <Btn kind="d" wide onClick={doAsk} testId="confirm-ok">{B5.revisionOk}</Btn>
          <Btn kind="s" wide onClick={() => setAsk(null)} testId="confirm-back">{B5.back}</Btn>
        </Confirm>
      )}
    </div>
  );

  return (
    <DetailFrame
      section="S3"
      top={error}
      confirm={askBox || undefined}
      buttons={buttons}
      head={head}
      headCardMo
      main={
        <section className="sec" data-section="S2">
          <Btn kind="g" copy="TX-H20-01" href={ROUTES.progress(c.id)} testId="to-progress" />
          <h2 className="t-h1" data-copy="TX-H20-02">{t("TX-H20-02")}</h2>
          <div className="sumrow">
            {auto ? <Badge status="완료" copy="TX-H08-09" /> : <Badge status="완료 승인 대기" copy="TX-H20-03" />}
            <span className="strong" data-testid="project-title">{p?.title}</span>
          </div>
          <div className="card">
            <h3 className="t-h3" data-copy="TX-H20-04">{t("TX-H20-04")}</h3>
            <ul className="files" data-testid="deliverables">
              {(c.deliverables ?? []).slice().reverse().map((d) => (
                <li key={d.at} className="file" data-testid="deliverable">
                  <span className="strong">{d.note}{d.fileNames.length > 0 ? ` (${d.fileNames.join(", ")})` : ` (${B5.noFiles})`}</span>
                  <span className="meta" style={{ whiteSpace: "nowrap" }}>{ymd(d.at)}</span>
                </li>
              ))}
              {!last && <li className="file"><span className="strong">{B3.noDate}</span></li>}
            </ul>
          </div>
        </section>
      }
    />
  );
}

export default function DeliverablePage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
