"use client";
// H-32 분쟁 조정(운영자). 정본: screens3.yaml H-32(S2~S4, extra_copy, states, drawn a~c), 05_계약_결제.md 05:51-54, 05:136, 하이파이 H-32-a~c.
// id가 없으면 분쟁 대기 목록(확인 항목 B6-1). 재개, 부분 정산, 전액 환불은 되돌릴 수 없어 확인 상자 뒤에 실행한다(개발 참고 10절, 확인 항목 B6-10).
// 양측 자료 제출 방식은 [미확정 분쟁 자료], 비율 기준은 [미확정 분쟁 기준]으로 둔다.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Pending, won, t } from "@/components/ui";
import { useRun } from "@/components/b4";
import { FieldError } from "@/components/form";
import { NoteBox, OpFrame, OpQueue, OpShell, useAsk } from "@/components/op";
import { B6 } from "@/copy/b6";
import { ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { pendingDisputes } from "@/domain/operator";

const RESULT_COPY = { "재개": "TX-H21-09", "부분 정산": "TX-H21-10", "전액 환불": "TX-H21-11" } as const;
const ratioOf = (text: string): number | null => (/^\d{1,2}$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= 99 ? Number(text) : null);

function View() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const router = useRouter();
  const { run, error } = useRun();
  const { setAsk, box } = useAsk();
  const [ratioMode, setRatioMode] = useState(sp.get("mode") === "ratio");
  const [ratio, setRatio] = useState("");
  const [err, setErr] = useState(false);

  return (
    <OpShell>
      {({ db, me }) => {
        if (!id) {
          return (
            <OpQueue
              titleCopy="TX-H32-01"
              rows={pendingDisputes(db).map((c) => ({
                id: c.id, title: db.projects.find((p) => p.id === c.projectId)?.title ?? "", href: ROUTES.opDispute(c.id),
                meta: [`${t("TX-H32-02")}: ${db.accounts.find((a) => a.id === c.clientId)?.name ?? ""}`, `${t("TX-H32-03")}: ${db.accounts.find((a) => a.id === c.partnerId)?.name ?? ""}`, `${B6.filed}: ${c.dispute ? ymd(c.dispute.at) : ""}`],
              }))}
            />
          );
        }
        const c = db.contracts.find((x) => x.id === id);
        if (!c || !c.dispute) return <Blocked />;
        const p = db.projects.find((x) => x.id === c.projectId);
        const name = (uid: string) => db.accounts.find((a) => a.id === uid)?.name ?? "";
        const open = c.status === "분쟁";
        const mutual = c.dispute.result?.kind === "합의 취소";
        const toQueue = () => router.push(ROUTES.opDispute());
        const resolve = (r: E.DisputeResult) => run((x, now) => E.resolveDispute(x, me.id, c.id, r, now), toQueue);
        const back = <Btn kind="s" copy="TX-H32-18" wide href={ROUTES.opDispute()} testId="to-queue" />;

        const confirmRatio = () => {
          const r = ratioOf(ratio);
          if (r === null) return setErr(true);
          setErr(false);
          setAsk({ label: "부분 정산 확인", title: B6.partialAsk.replace("{r}", String(r)).replace("{f}", String(100 - r)), ok: B6.partialOk, onOk: () => resolve({ kind: "부분 정산", ratio: r }) });
        };
        const r = ratioOf(ratio);

        const badge = c.status === "분쟁" ? <Badge status="분쟁" copy="TX-H21-03" /> : c.status === "계약 취소" ? <Badge status="계약 취소" copy="TX-H21-12" /> : <Badge status={c.status} prefix="계약" />;

        const side = !open ? (
          <>
            {mutual ? (
              <NoteBox testId="mutual-note"><p data-copy="TX-H32-17">{t("TX-H32-17")}</p></NoteBox>
            ) : (
              <NoteBox testId="done-note">
                <p>{B6.doneAlready}</p>
                {c.dispute.result && c.dispute.result.kind !== "합의 취소" && <p data-copy={RESULT_COPY[c.dispute.result.kind]}>{t(RESULT_COPY[c.dispute.result.kind])}</p>}
              </NoteBox>
            )}
            {back}
          </>
        ) : ratioMode ? (
          <div className="form">
            <div className="fld">
              <label className="lab" htmlFor="op-ratio" data-copy="TX-H32-12">{t("TX-H32-12")}</label>
              <input id="op-ratio" className={`in${err ? " is-err" : ""}`} type="text" inputMode="numeric" value={ratio} aria-invalid={err || undefined} aria-label={B6.ratioLabel} onChange={(e) => setRatio(e.target.value)} />
              {err && <FieldError id="op-ratio" copy="TX-H32-16" />}
              <p className="help" data-copy="TX-H32-13">{t("TX-H32-13")}</p>
              {r !== null && <p className="help" data-testid="ratio-split">{B6.ratioSplit.replace("{r}", String(r)).replace("{f}", String(100 - r))}</p>}
            </div>
            <div className="badges"><Pending id="분쟁 기준" /></div>
            <div className="acts">
              <Btn kind="p" copy="TX-H32-14" wide onClick={confirmRatio} testId="confirm-partial" />
              <Btn kind="g" copy="TX-H32-15" wide onClick={() => { setRatioMode(false); setErr(false); }} testId="cancel-ratio" />
            </div>
          </div>
        ) : (
          <>
            <div className="h3row"><h3 className="t-h3" data-copy="TX-H21-08">{t("TX-H21-08")}</h3></div>
            <div className="acts">
              <Btn kind="s" copy="TX-H32-08" wide testId="resume" onClick={() => setAsk({ label: "계약 재개 확인", title: B6.resumeAsk, ok: B6.resumeOk, onOk: () => resolve({ kind: "재개" }) })} />
              <Btn kind="s" copy="TX-H32-09" wide testId="partial" onClick={() => { setRatioMode(true); setRatio(""); setErr(false); }} />
              <Btn kind="d" copy="TX-H32-10" wide testId="refund" onClick={() => setAsk({ label: "전액 환불 확인", title: B6.refundAsk, ok: B6.refundOk, onOk: () => resolve({ kind: "전액 환불" }) })} />
            </div>
            <p className="note" data-copy="TX-H32-11">{t("TX-H32-11")}</p>
            <div className="badges"><Pending id="분쟁 기준" /></div>
          </>
        );

        return (
          <OpFrame
            section="S4"
            top={<>{box}{error}</>}
            side={side}
            main={
              <>
                <section className="sec" data-section="S2">
                  <h2 className="t-h1" data-copy="TX-H32-01">{t("TX-H32-01")}</h2>
                  <div className="sumrow">{badge}<span className="strong" data-testid="project-title">{p?.title}</span></div>
                  <dl className="kvs c2">
                    <div className="kv"><dt data-copy="TX-H32-02">{t("TX-H32-02")}</dt><dd>{name(c.clientId)}</dd></div>
                    <div className="kv"><dt data-copy="TX-H32-03">{t("TX-H32-03")}</dt><dd>{name(c.partnerId)}</dd></div>
                    <div className="kv"><dt data-copy="TX-H32-04">{t("TX-H32-04")}</dt><dd data-testid="amount">{c.terms.amount === null ? "-" : won(c.terms.amount)}</dd></div>
                    <div className="kv"><dt data-copy="TX-H21-04">{t("TX-H21-04")}</dt><dd>{ymd(c.dispute.at)}</dd></div>
                  </dl>
                  {open && (
                    <NoteBox>
                      <p data-copy="TX-H32-05">{t("TX-H32-05")}</p>
                      <p data-copy="TX-H32-19">{t("TX-H32-19")}</p>
                    </NoteBox>
                  )}
                </section>
                <section className="sec" data-section="S3">
                  <div className="card">
                    <ul className="files">
                      <li className="file"><span className="lab" data-copy="TX-H32-06">{t("TX-H32-06")}</span><span className="strong">{B6.noFiles}</span></li>
                      <li className="file"><span className="lab" data-copy="TX-H32-07">{t("TX-H32-07")}</span><span className="strong">{B6.noFiles}</span></li>
                    </ul>
                    <div className="badges"><Pending id="분쟁 자료" /></div>
                  </div>
                </section>
              </>
            }
          />
        );
      }}
    </OpShell>
  );
}

export default function OperatorDisputePage() {
  return <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>;
}
