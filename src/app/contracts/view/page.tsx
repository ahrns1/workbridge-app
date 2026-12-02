"use client";
// H-08 계약서 화면. 정본: screens.yaml H-08(S2~S6, extra_copy, states), 05_계약_결제.md 단계 표 4~6행과 상태 전이, 하이파이 H-08-a~d.
// 보는 사람(클라이언트, 파트너)과 계약 상태로 S6 버튼이 갈린다. 계약 거절과 계약 취소는 확인 상자(CP-10)를 거친다(개발 참고 10절).
// 계약서 고치기, 계약서 수정 요청 입력, 수정 이력은 모델에 그림이 없어 이번 판 전용 구성이다(확인 항목 B4-7, B4-8).
import { Check, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Confirm, Header, Pending, Screen, Tx, t, won } from "@/components/ui";
import { ContractTimeline, DetailFrame, useConfirmFocus, useRequireLogin, useRun, type SideBtn } from "@/components/b4";
import { MoneyInput } from "@/components/form";
import { B3 } from "@/copy/b3";
import { B4 } from "@/copy/b4";
import { useDb } from "@/data/useStore";
import { fill, maskName, parseMoney, ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import type { Contract } from "@/domain/types";

type Ask = "reject" | "cancel";
const BADGE_COPY: Record<string, string> = { "서명 대기": "TX-H08-02", "결제 대기": "TX-H08-30" };

function Seal({ at, label }: { at: number | null; label: string }) {
  return (
    <div className="card" data-testid={`seal-${label}`}>
      <h3 className="t-h3" data-copy={label === "client" ? "TX-H08-19" : "TX-H08-20"}>{t(label === "client" ? "TX-H08-19" : "TX-H08-20")}</h3>
      {at ? (
        <div className="seal is-on" data-signed="1"><span className="seal-mark" aria-hidden="true"><Check className="ic" /></span><span data-copy="TX-H08-22">{fill(t("TX-H08-22"), ymd(at))}</span></div>
      ) : (
        <div className="seal" data-signed="0" data-copy="TX-H08-21">{t("TX-H08-21")}</div>
      )}
    </div>
  );
}

function View() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [editing, setEditing] = useState(false);
  const [changing, setChanging] = useState(false);
  const [history, setHistory] = useState(false);
  const [text, setText] = useState("");
  const [form, setForm] = useState({ scope: "", amount: "", period: "", deliverables: "", dueDate: "" });
  const [err, setErr] = useState<"" | "amount" | "term" | "change">("");
  const { run, error } = useRun();
  const askRef = useConfirmFocus(ask || editing || changing);
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;

  const c = db.contracts.find((x) => x.id === id);
  if (!c) return <Blocked />;
  if (me.id !== c.clientId && me.id !== c.partnerId) return <Blocked copy="TX-CM-09" />;
  const isClient = me.id === c.clientId;
  const p = db.projects.find((x) => x.id === c.projectId);
  const nameOf = (uid: string) => maskName(db.accounts.find((a) => a.id === uid)?.name ?? "");
  const waiting = c.status === "서명 대기";
  const confirmed = !!c.clientConfirmedAt;
  const mySigned = isClient ? !!c.clientSignedAt : !!c.partnerSignedAt;
  const progressStatus = ["진행 중", "완료 승인 대기", "분쟁", "완료"].includes(c.status);

  const startEdit = () => {
    setForm({ scope: c.terms.scope, amount: c.terms.amount != null ? String(c.terms.amount) : "", period: c.terms.period, deliverables: c.terms.deliverables, dueDate: c.terms.dueDate });
    setErr(""); setAsk(null); setChanging(false); setEditing(true);
  };
  const saveEdit = () => {
    if (!form.scope.trim() || !form.period.trim()) return setErr("term");
    setErr(""); setEditing(false);
    run((x, now) => E.editContract(x, me.id, c.id, { scope: form.scope.trim(), amount: parseMoney(form.amount), period: form.period.trim(), deliverables: form.deliverables.trim(), dueDate: form.dueDate }, now));
  };
  const confirm = () => {
    if (c.terms.amount === null) return setErr("amount");
    setErr("");
    run((x, now) => E.confirmContract(x, me.id, c.id, now));
  };
  // 같은 요청 두 번은 첫 결과를 돌려준다(R-05). 고친 뒤 다시 서명할 수 있도록 요청 키에 이력 길이를 넣는다.
  const sign = () => run((x, now) => E.signContract(x, me.id, c.id, now, `sign:${c.id}:${me.id}:${c.history.length}`));
  const sendChange = () => {
    if (!text.trim()) return setErr("change");
    const body = text.trim();
    setErr(""); setChanging(false); setText("");
    run((x, now) => E.requestContractChange(x, me.id, c.id, body, now));
  };
  const doAsk = () => {
    const a = ask;
    setAsk(null);
    if (a === "reject") run((x, now) => E.rejectContract(x, me.id, c.id, now), () => router.push(ROUTES.myApplications()));
    else if (a === "cancel") run((x, now) => E.cancelContractBeforePayment(x, me.id, c.id, now), () => router.push(ROUTES.applicants(c.projectId)));
  };
  const toAsk = (a: Ask) => { setErr(""); setEditing(false); setChanging(false); setAsk(a); };

  // ---- S6 버튼(보는 사람과 계약 상태) ----
  const buttons: SideBtn[] = [];
  let head: React.ReactNode = null;
  let notes: React.ReactNode = null;
  let leadNote: React.ReactNode = null;
  const progressBtn: SideBtn = { key: "progress", kind: "s", copy: "TX-H03-28", href: ROUTES.progress(c.id), testId: "to-progress" };
  if (isClient) {
    if (waiting) {
      if (!confirmed) buttons.push({ key: "confirm", kind: "p", copy: "TX-H08-27", onClick: confirm, testId: "confirm" });
      else if (!mySigned) buttons.push({ key: "sign", kind: "p", copy: "TX-H08-38", onClick: sign, testId: "sign" });
      buttons.push({ key: "edit", kind: "s", copy: "TX-H08-36", onClick: startEdit, testId: "edit" });
      buttons.push({ key: "cancel", kind: "d", copy: "TX-H08-28", onClick: () => toAsk("cancel"), testId: "cancel" });
      if (confirmed) leadNote = <p className="note" data-copy="TX-H08-37">{t("TX-H08-37")}</p>;
    } else if (c.status === "결제 대기") {
      head = <p className="note" data-copy="TX-H08-32">{t("TX-H08-32")}</p>;
      buttons.push({ key: "pay", kind: "p", copy: "TX-H08-31", href: ROUTES.pay(c.id), testId: "to-pay" });
      buttons.push({ key: "cancel", kind: "d", copy: "TX-H08-28", onClick: () => toAsk("cancel"), testId: "cancel" });
    } else if (progressStatus) buttons.push(progressBtn);
  } else {
    if (waiting) {
      buttons.push({ key: "sign", kind: "p", copy: "TX-H08-23", onClick: confirmed && !mySigned ? sign : undefined, disabled: !confirmed || mySigned, testId: "sign" });
      buttons.push({ key: "change", kind: "s", copy: "TX-H08-24", onClick: () => { setAsk(null); setEditing(false); setErr(""); setChanging(true); }, disabled: !confirmed, testId: "change" });
      buttons.push({ key: "reject", kind: "d", copy: "TX-H08-25", onClick: () => toAsk("reject"), testId: "reject" });
      if (!confirmed) notes = <p className="note" data-copy="TX-H08-29" data-testid="why-disabled">{t("TX-H08-29")}</p>;
    } else if (c.status === "결제 대기") {
      head = <p className="note" data-copy="TX-H08-32">{t("TX-H08-32")}</p>;
    } else if (progressStatus) buttons.push(progressBtn);
  }
  const warn = !isClient && (waiting || c.status === "결제 대기") && (
    <div className="box b-warn" data-testid="warn-box">
      <TriangleAlert className="ic" aria-hidden="true" />
      <div className="box-b"><p data-copy="TX-H08-26">{t("TX-H08-26")}</p></div>
    </div>
  );
  const cancelNote = c.status === "계약 취소" && <p className="note" data-testid="cancelled-note">{B4.cancelledNote}</p>;

  const askBox = ask && ((ask === "reject" && !isClient && waiting) || (ask === "cancel" && isClient && (waiting || c.status === "결제 대기"))) && (
    <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
      <Confirm label={ask === "reject" ? "계약 거절" : "계약 취소"} title={<Tx id={ask === "reject" ? "TX-H08-33" : "TX-H08-39"} />}>
        <Btn kind="d" copy={ask === "reject" ? "TX-H08-34" : "TX-H08-40"} wide onClick={doAsk} testId="confirm-ok" />
        <Btn kind="s" copy={ask === "reject" ? "TX-H08-35" : "TX-H08-41"} wide onClick={() => setAsk(null)} testId="confirm-back" />
      </Confirm>
    </div>
  );
  const changeBox = changing && !isClient && waiting && (
    <div ref={askRef} tabIndex={-1} className="card" data-testid="change-box">
      <div className="fld">
        <label className="lab" htmlFor="c-change">{B4.changeLabel}</label>
        <textarea id="c-change" className={`in ta${err === "change" ? " is-err" : ""}`} rows={4} value={text} onChange={(e) => setText(e.target.value)} />
        {err === "change" && <p className="ferr" role="alert" data-testid="change-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B4.changeEmpty}</span></p>}
      </div>
      <div className="acts">
        <Btn kind="p" wide onClick={sendChange} testId="change-send">{B4.changeSend}</Btn>
        <Btn kind="s" copy="TX-H08-35" wide onClick={() => { setChanging(false); setErr(""); }} testId="change-back" />
      </div>
    </div>
  );

  const terms = (
    <section className="sec" data-section="S4">
      {editing && isClient && waiting ? (
        <div ref={askRef} tabIndex={-1} className="card" data-testid="edit-box">
          <div className="fld">
            <label className="lab" htmlFor="c-scope" data-copy="TX-H08-10">{t("TX-H08-10")}</label>
            <textarea id="c-scope" className={`in ta${err === "term" && !form.scope.trim() ? " is-err" : ""}`} rows={3} value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} />
          </div>
          <div className="fld">
            <label className="lab" htmlFor="c-amount" data-copy="TX-H08-11">{t("TX-H08-11")}</label>
            <MoneyInput id="c-amount" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} />
          </div>
          <div className="fld">
            <label className="lab" htmlFor="c-period" data-copy="TX-H08-12">{t("TX-H08-12")}</label>
            <input id="c-period" className={`in${err === "term" && !form.period.trim() ? " is-err" : ""}`} type="text" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} />
          </div>
          <div className="fld">
            <label className="lab" htmlFor="c-deliv" data-copy="TX-H08-13">{t("TX-H08-13")}</label>
            <input id="c-deliv" className="in" type="text" value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} />
          </div>
          <div className="fld">
            <label className="lab" htmlFor="c-due" data-copy="TX-H08-14">{t("TX-H08-14")}</label>
            <input id="c-due" className="in" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          {err === "term" && <p className="ferr" role="alert" data-testid="term-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B4.errTerm}</span></p>}
          <div className="acts">
            <Btn kind="p" wide onClick={saveEdit} testId="edit-save">{B4.editSave}</Btn>
            <Btn kind="s" wide onClick={() => { setEditing(false); setErr(""); }} testId="edit-cancel">{B4.editCancel}</Btn>
          </div>
        </div>
      ) : (
        <>
          <div className="card">
            <dl className="kvs c2">
              <div className="kv"><dt data-copy="TX-H08-10">{t("TX-H08-10")}</dt><dd>{c.terms.scope}</dd></div>
              <div className="kv"><dt data-copy="TX-H08-11">{t("TX-H08-11")}</dt><dd data-testid="terms-amount">{c.terms.amount != null ? won(c.terms.amount) : B3.noDate}</dd></div>
              <div className="kv"><dt data-copy="TX-H08-12">{t("TX-H08-12")}</dt><dd>{c.terms.period}</dd></div>
              <div className="kv"><dt data-copy="TX-H08-13">{t("TX-H08-13")}</dt><dd>{c.terms.deliverables || B3.noDate}</dd></div>
              <div className="kv"><dt data-copy="TX-H08-14">{t("TX-H08-14")}</dt><dd>{c.terms.dueDate || B3.noDate}</dd></div>
              <div className="kv"><dt data-copy="TX-H08-15">{t("TX-H08-15")}</dt><dd><span data-copy="TX-H08-16">{t("TX-H08-16")}</span> <Pending id="D-01" /></dd></div>
              <div className="kv"><dt data-copy="TX-H08-17">{t("TX-H08-17")}</dt><dd><Pending id="수정 횟수" /></dd></div>
            </dl>
          </div>
          {err === "amount" && <p className="ferr" role="alert" data-testid="amount-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B4.errAmount}</span></p>}
          <Btn kind="g" copy="TX-H08-18" onClick={() => setHistory(!history)} testId="history-toggle" />
          {history && <HistoryList c={c} />}
        </>
      )}
    </section>
  );

  return (
    <DetailFrame
      section="S6"
      top={<>{error}{changeBox}</>}
      confirm={askBox || undefined}
      buttons={buttons}
      head={head}
      leadNote={leadNote}
      notes={<>{notes}{warn}{cancelNote}</>}
      main={
        <>
          <section className="sec" data-section="S2">
            <h2 className="t-h1" data-copy="TX-H08-01">{t("TX-H08-01")}</h2>
            <div className="sumrow">
              <Badge status={c.status} copy={BADGE_COPY[c.status]} />
              <span className="strong" data-testid="project-title">{p?.title}</span>
            </div>
            <dl className="kvs c2">
              <div className="kv"><dt data-copy="TX-H08-03">{t("TX-H08-03")}</dt><dd>{nameOf(c.clientId)}</dd></div>
              <div className="kv"><dt data-copy="TX-H08-04">{t("TX-H08-04")}</dt><dd>{nameOf(c.partnerId)}</dd></div>
            </dl>
          </section>
          {c.status !== "계약 취소" && <section className="sec" data-section="S3"><div className="card"><ContractTimeline c={c} db={db} /></div></section>}
          {terms}
          <section className="sec" data-section="S5">
            <div className="g2 sig">
              <Seal at={c.clientSignedAt} label="client" />
              <Seal at={c.partnerSignedAt} label="partner" />
            </div>
          </section>
        </>
      }
    />
  );
}

/** 수정 이력 보기(TX-H08-18): 계약 이력과 파트너의 수정 요청 내용(05 단계 5행 "시스템은 수정 이력을 저장한다") */
function HistoryList({ c }: { c: Contract }) {
  const items = [...c.history].map((h) => ({ at: h.at, text: h.event === "계약서 수정 요청" ? `${h.event}: ${c.changeRequests.find((r) => r.at === h.at)?.text ?? ""}` : h.event }));
  return (
    <div data-testid="history">
      <h3 className="t-h3">{B4.historyTitle}</h3>
      {items.length === 0 ? <p className="note">{B4.historyNone}</p> : (
        <ul className="hist">{items.map((h, i) => <li key={i}>{ymd(h.at)} {h.text}</li>)}</ul>
      )}
    </div>
  );
}

export default function ContractViewPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
