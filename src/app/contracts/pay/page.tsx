"use client";
// H-09 결제 화면(모의). 정본: screens.yaml H-09(S2~S6, extra_copy, states), 05_계약_결제.md 단계 표 7행, 하이파이 H-09-a~c.
// 결제는 모의다. 실제 카드 번호나 계좌를 입력받지 않는다. 결제 수단은 미확정이라 하이파이 표지와 자리표시 선택지를 그대로 보인다(확인 항목 B4-9).
// 수수료, 결제 금액, 결제 기한은 미확정 표지다(숫자를 지어내지 않는다, 개발 참고 12절 S2).
// 서버판(NEXT_PUBLIC_BACKEND=supabase, 설계 09 문서 7절): 결제 버튼은 payPrepare 뒤 토스 결제창(테스트 키)을 연다.
// 결제창에서 돌아오면(r=ok|fail) payConfirm 또는 payFail을 한 번 부른다. 승인 성공 뒤 반영 실패면 오류 상자의 다시 시도가 payConfirm을 다시 부른다(토스 재승인 없음).
import { Info, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ROUTES, withBase } from "@/app/routes";
import { Badge, Blocked, Btn, Confirm, Header, Pending, Screen, Tx, t, won } from "@/components/ui";
import { DetailFrame, ErrorBox, useConfirmFocus, useRequireLogin, useRun } from "@/components/b4";
import { B4 } from "@/copy/b4";
import { SV } from "@/copy/server";
import * as R from "@/data/repository";
import { openTossPayment } from "@/data/tossPay";
import { useDb } from "@/data/useStore";
import { fill, maskName } from "@/domain/display";

const METHODS = ["pm-1", "pm-2"] as const;

function View() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const busyView = params.get("busy") === "1";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [ask, setAsk] = useState(false);
  const [method, setMethod] = useState<string>(METHODS[0]); // 하이파이 H-09-a, b: 첫 결제 수단이 선택된 상태
  const [methodErr, setMethodErr] = useState(false);
  const [done, setDone] = useState(false);
  const { run, error, busy: runBusy } = useRun();
  const [payRetry, setPayRetry] = useState<null | (() => void)>(null);
  const [paying, setPaying] = useState(false);
  const [returning, setReturning] = useState(false);
  const handled = useRef(false);
  const back = params.get("r");
  const askRef = useConfirmFocus(ask);
  const firstChoice = useRef<HTMLInputElement>(null);
  useRequireLogin(ready, !!me);

  const c = db?.contracts.find((x) => x.id === id);
  // 결제 실패 표시(H-09-c): 이 계약의 마지막 결제 시도가 실패이고 계약이 아직 결제 대기일 때
  const lastPay = db?.payments.filter((x) => x.contractId === id).at(-1);
  const failed = !!c && c.status === "결제 대기" && lastPay?.result === "실패";
  useEffect(() => {
    if (failed) firstChoice.current?.focus(); // H-09-c: S4 결제 수단으로 포커스
  }, [failed]);
  // 서버판: 토스 결제창에서 돌아왔을 때 한 번만 승인 또는 실패를 처리한다
  useEffect(() => {
    if (!ready || !me || handled.current || !back || R.backendKind() !== "supabase") return;
    handled.current = true;
    const orderId = params.get("orderId") ?? "";
    const settle = () => {
      setPayRetry(null);
      setReturning(true);
      const req = back === "ok"
        ? R.pay("payConfirm", { orderId, paymentKey: params.get("paymentKey") ?? "", amount: Number(params.get("amount")) })
        : R.pay("payFail", { orderId });
      req.then(
        (out) => {
          setReturning(false);
          if (out.result === "성공") { setDone(true); router.replace(ROUTES.progress(id)); } else router.replace(ROUTES.pay(id));
        },
        () => { setReturning(false); setPayRetry(() => settle); },
      );
    };
    settle();
  }, [ready, me, back, params, id, router]);

  if (!ready || !db || !me || done || returning) return <main className="wrap pg" />;
  if (!c) return <Blocked />;
  if (me.id !== c.clientId) return <Blocked copy="TX-CM-09" />;
  // 결제 대기 계약이 있을 때만 이 화면을 연다(H-09 states 빈 화면). 그 밖의 상태는 계약서 화면이 받는다.
  if (c.status !== "결제 대기") return <ToContract id={c.id} />;
  const p = db.projects.find((x) => x.id === c.projectId);
  const partner = db.accounts.find((x) => x.id === c.partnerId);

  const pay = () => {
    if (!method) { setMethodErr(true); firstChoice.current?.focus(); return; }
    setMethodErr(false);
    // 같은 요청 두 번은 한 번만 처리한다(R-05). 실패 뒤 다시 결제할 수 있도록 요청 키에 결제 시도 수를 넣는다.
    const key = `pay:${c.id}:${db.payments.filter((x) => x.contractId === c.id).length}`;
    if (R.backendKind() === "supabase") return payWithToss();
    run("payContract", { contractId: c.id, requestKey: key }, (r) => { if (r === "성공") { setDone(true); router.push(ROUTES.progress(c.id)); } });
  };
  /** 서버판: 주문 준비(금액은 서버가 정함) 뒤 토스 결제창. 결제창을 닫으면(USER_CANCEL) 아무 표시 없이 돌아온다 */
  const payWithToss = () => {
    setPayRetry(null);
    setPaying(true);
    R.pay("payPrepare", { contractId: c.id })
      .then((o) => {
        const here = `${window.location.origin}${withBase(ROUTES.pay(c.id))}`;
        return openTossPayment({ orderId: String(o.orderId), amount: Number(o.amount), orderName: String(o.orderName), successUrl: `${here}&r=ok`, failUrl: `${here}&r=fail` });
      })
      .catch((e: { code?: string }) => { if (e?.code !== "USER_CANCEL") setPayRetry(() => payWithToss); })
      .finally(() => setPaying(false));
  };
  const cancel = () => { setAsk(false); run("cancelContractBeforePayment", { contractId: c.id }, () => { setDone(true); router.push(ROUTES.applicants(c.projectId)); }); };
  const busy = busyView || paying || runBusy;

  const total = <div className="tot"><span className="lab" data-copy="TX-H09-10">{t("TX-H09-10")}</span><Pending id="O-05" /></div>;
  const buttons = [
    { key: "pay", kind: "p" as const, copy: "TX-H09-11", onClick: pay, busy, testId: "pay" },
    { key: "cancel", kind: "d" as const, copy: "TX-H09-12", onClick: () => setAsk(true), testId: "cancel" },
  ];

  return (
    <DetailFrame
      section="S6"
      top={error ?? (payRetry ? <ErrorBox onRetry={payRetry} /> : null)}
      confirm={
        ask && (
            <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(false); }}>
              <Confirm label="계약 취소" title={<Tx id="TX-H09-15" />}>
                <Btn kind="d" copy="TX-H09-16" wide onClick={cancel} testId="confirm-ok" />
                <Btn kind="s" copy="TX-H09-17" wide onClick={() => setAsk(false)} testId="confirm-back" />
              </Confirm>
            </div>
        )
      }
      buttons={buttons}
      cardHead={total}
      bar={total}
      barMax={1}
      main={
        <>
          <section className="sec" data-section="S2">
            <h2 className="t-h1" data-copy="TX-H09-01">{t("TX-H09-01")}</h2>
            <div className="sumrow">
              <Badge status="결제 대기" copy="TX-H09-02" />
              <span className="strong" data-testid="project-title">{p?.title}</span>
            </div>
            <dl className="kvs c1"><div className="kv"><dt data-copy="TX-H09-03">{t("TX-H09-03")}</dt><dd>{maskName(partner?.name ?? "")}</dd></div></dl>
            {failed && (
              <div className="box b-risk" role="alert" data-testid="pay-failed">
                <TriangleAlert className="ic" aria-hidden="true" />
                <div className="box-b">
                  <p className="strong" data-copy="TX-H09-13">{fill(t("TX-H09-13"), B4.payFailReason)}</p>
                  <p data-copy="TX-H09-14">{t("TX-H09-14")}</p>
                </div>
              </div>
            )}
          </section>
          <section className="sec" data-section="S3">
            <table className="amt">
              <tbody>
                <tr><th scope="row" data-copy="TX-H09-04">{t("TX-H09-04")}</th><td className="num" data-testid="amount">{won(c.terms.amount ?? 0)}</td></tr>
                <tr><th scope="row" data-copy="TX-H09-05">{t("TX-H09-05")}</th><td className="num"><Pending id="O-05" /></td></tr>
                <tr className="total"><th scope="row" data-copy="TX-H09-06">{t("TX-H09-06")}</th><td className="num"><Pending id="D-01" /></td></tr>
              </tbody>
            </table>
          </section>
          <section className="sec" data-section="S4">
            <div className="card">
              <fieldset className="fld">
                <legend className="lab"><span data-copy="TX-H09-07">{t("TX-H09-07")}</span> <Pending id="결제 수단" /></legend>
                <div className="choices col">
                  {METHODS.map((m, i) => (
                    <label key={m} className={`choice${method === m ? " is-on" : ""}`}>
                      <input ref={i === 0 ? firstChoice : undefined} className="sr" type="radio" name="pm" value={m} checked={method === m} onChange={() => { setMethod(m); setMethodErr(false); }} data-testid={`method-${i + 1}`} />
                      <span className="mark" />
                      <span>[결제 수단]</span>
                    </label>
                  ))}
                </div>
                {methodErr && <p className="ferr" role="alert" data-testid="method-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B4.errPayMethod}</span></p>}
              </fieldset>
            </div>
          </section>
          <section className="sec" data-section="S5">
            <div className="box b-info">
              <Info className="ic" aria-hidden="true" />
              <div className="box-b">
                {R.backendKind() === "supabase" && <p className="strong" data-testid="pay-test-notice">{SV.payNotice}</p>}
                <p data-copy="TX-H09-08">{t("TX-H09-08")}</p>
                <p className="meta-l"><span data-copy="TX-H09-09">{t("TX-H09-09")}</span> <Pending id="기한" /></p>
              </div>
            </div>
          </section>
        </>
      }
    />
  );
}

/** 결제 대기가 아닌 계약은 계약서 화면으로 보낸다 */
function ToContract({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(ROUTES.contract(id)); }, [id, router]);
  return <main className="wrap pg" />;
}

export default function PayPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
