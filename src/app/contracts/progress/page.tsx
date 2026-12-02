"use client";
// H-10 프로젝트 진행 화면. 정본: screens.yaml H-10(S2~S6, extra_copy, states, drawn 7개), 05_계약_결제.md 단계 표 8행, 하이파이 H-10-a~g.
// 결과물 제출 입력, 합의 취소 요청과 응답은 모델에 글이 없어 이번 판 전용 글이다(확인 항목 B5-2, B5-5). 분쟁 접수는 확인 상자(TX-H10-14~16)를 거친다.
// 진행 화면을 여는 계약 상태: 진행 중, 완료 승인 대기, 분쟁, 완료, 계약 취소(C-04, C-05, C-06). 그 밖의 취소와 서명 대기, 결제 대기는 계약서 화면이 받는다.
import { Info, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Band, Blocked, Confirm, Header, Screen, RiskBox, Btn, t, Tx } from "@/components/ui";
import { ContractTimeline, DetailFrame, useConfirmFocus, useRequireLogin, useRun, type SideBtn } from "@/components/b4";
import { B3 } from "@/copy/b3";
import { B4 } from "@/copy/b4";
import { B5 } from "@/copy/b5";
import { useDb } from "@/data/useStore";
import { fill, num } from "@/domain/display";
import * as E from "@/domain/engine";

type Ask = "dispute" | "mutual" | "agree";

function View() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [form, setForm] = useState(false);
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [formErr, setFormErr] = useState<"" | "note" | "file">("");
  const [sent, setSent] = useState(false);
  const [mRatio, setMRatio] = useState("");
  const [mErr, setMErr] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { run, error } = useRun();
  const askRef = useConfirmFocus(ask || form);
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
    head = <p className="note" data-copy="TX-H10-13">{t("TX-H10-13")}</p>; // PC 카드 안, 모바일은 아래 고정 띠 안(하이파이 H-10-b, H-10-e)
    buttons.push(chat);
  } else if (!isClient && st === "진행 중") {
    buttons.push({ key: "submit", kind: "p", copy: "TX-H10-05", onClick: () => { setAsk(null); setFormErr(""); setForm(true); }, testId: "submit-deliverable" }, chat);
  } else if (isClient && st === "완료 승인 대기") {
    buttons.push({ key: "review", kind: "p", copy: "TX-H10-17", href: ROUTES.deliverable(c.id), testId: "review-deliverable" }, chat);
  } else buttons.push(chat);

  // 합의 취소(C-04): 요청한 쪽은 기다리고, 요청받은 쪽은 동의나 거절을 한다(확인 항목 B5-5)
  const mc = c.mutualCancel;
  const mutualMine = !!mc && mc.by === me.id;
  const mutualTheirs = !!mc && mc.by !== me.id;
  const openAsk = (a: Ask) => { setForm(false); setMRatio(""); setMErr(false); setAsk(a); };

  // S6 그 밖의 행동
  const s6 = (st === "진행 중" || st === "완료 승인 대기" || disputed) && (
    <section className="sec" data-section="S6">
      <p className="note" data-copy={disputed ? "TX-H10-18" : "TX-H10-09"}>{t(disputed ? "TX-H10-18" : "TX-H10-09")}</p>
      {mutualMine && <p className="note" data-testid="mutual-mine">{B5.mutualMine}</p>}
      {mutualTheirs && <p className="note" data-testid="mutual-theirs">{B5.mutualTheirs}</p>}
      {mc && mc.ratio !== undefined && <p className="note" data-testid="mutual-ratio">{B5.mutualTheirsRatio.replace("{r}", String(mc.ratio)).replace("{f}", String(100 - mc.ratio))}</p>}
      <div className="frow">
        {!mc && <Btn kind="s" copy="TX-H10-07" onClick={() => openAsk("mutual")} testId="mutual-cancel" />}
        {mutualTheirs && <Btn kind="s" onClick={() => openAsk("agree")} testId="mutual-agree">{B5.mutualAgree}</Btn>}
        {mutualTheirs && <Btn kind="g" onClick={() => run((x, now) => E.respondMutualCancel(x, me.id, c.id, false, now))} testId="mutual-refuse">{B5.mutualRefuse}</Btn>}
        {!disputed && <Btn kind="d" copy="TX-H10-08" onClick={() => openAsk("dispute")} testId="dispute" />}
      </div>
    </section>
  );

  const mRatioVal = /^\d{1,3}$/.test(mRatio.trim()) && Number(mRatio) <= 100 ? Number(mRatio) : null;
  const doAsk = () => {
    const a = ask;
    if (a === "mutual" && mRatioVal === null) { setMErr(true); return; }
    setAsk(null);
    if (a === "dispute") run((x, now) => E.fileDispute(x, me.id, c.id, now, `dispute:${c.id}`));
    else if (a === "mutual") run((x, now) => E.requestMutualCancel(x, me.id, c.id, mRatioVal as number, now));
    else if (a === "agree") run((x, now) => E.respondMutualCancel(x, me.id, c.id, true, now));
  };
  const askBox = ask && (
    <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
      {ask === "dispute" ? (
        <Confirm label="분쟁 접수 확인" title={<Tx id="TX-H10-14" />}>
          <Btn kind="d" copy="TX-H10-15" wide onClick={doAsk} testId="confirm-ok" />
          <Btn kind="s" copy="TX-H10-16" wide onClick={() => setAsk(null)} testId="confirm-back" />
        </Confirm>
      ) : (<>
        {ask === "mutual" && (
          <div className="fld">
            {/* 확인 상자는 PC 카드와 모바일 띠에 한 번씩 그려지므로 id를 쓰지 않는다. 이름은 aria-label로 준다. */}
            <span className="lab">{B5.mutualRatioLabel}</span>
            <input data-testid="m-ratio" aria-label={B5.mutualRatioLabel} className={`in${mErr ? " is-err" : ""}`} type="text" inputMode="numeric" value={mRatio} aria-invalid={mErr || undefined} onChange={(e) => { setMRatio(e.target.value); setMErr(false); }} />
            {mErr && <p className="ferr" role="alert" data-testid="mutual-ratio-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B5.mutualRatioErr}</span></p>}
            <p className="help">{B5.mutualRatioHelp}</p>
            {mRatioVal !== null && <p className="help" data-testid="mutual-ratio-split">{B5.mutualRatioSplit.replace("{r}", String(mRatioVal)).replace("{f}", String(100 - mRatioVal))}</p>}
          </div>
        )}
        <Confirm label={ask === "mutual" ? "합의 취소 요청 확인" : "합의 취소 동의 확인"} title={ask === "mutual" ? B5.mutualAsk : B5.mutualAgreeAsk}>
          <Btn kind="d" wide onClick={doAsk} testId="confirm-ok">{ask === "mutual" ? B5.mutualOk : B5.mutualAgreeOk}</Btn>
          <Btn kind="s" wide onClick={() => setAsk(null)} testId="confirm-back">{B5.back}</Btn>
        </Confirm>
      </>)}
    </div>
  );

  // 결과물 제출 입력(파트너). 설명이 있어야 보낼 수 있다. 파일은 이름만 남긴다.
  const addFile = (file?: File) => {
    if (!file) return;
    if (E.validateUpload(file.name, file.size)) { setFormErr("file"); return; }
    setFormErr("");
    setFiles((cur) => (cur.includes(file.name) ? cur : [...cur, file.name]));
  };
  const send = () => {
    if (!note.trim()) return setFormErr("note");
    const body = { note, fileNames: files };
    setFormErr(""); setForm(false); setNote(""); setFiles([]);
    run((x, now) => E.submitDeliverable(x, me.id, c.id, body, now, `deliverable:${c.id}:${c.history.length}`), () => setSent(true));
  };
  const formBox = form && !isClient && st === "진행 중" && (
    <div ref={askRef} tabIndex={-1} className="card" data-testid="deliverable-form">
      <h3 className="t-h3">{B5.submitTitle}</h3>
      <div className="fld">
        <label className="lab" htmlFor="d-note">{B5.noteLabel}</label>
        <textarea id="d-note" className={`in ta${formErr === "note" ? " is-err" : ""}`} rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
        {formErr === "note" && <p className="ferr" role="alert" data-testid="note-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B5.noteEmpty}</span></p>}
      </div>
      <div className="fld">
        <p className="lab">{B5.fileLabel}</p>
        <div className="frow">
          <input ref={fileRef} type="file" className="sr" tabIndex={-1} aria-label={B5.fileButton} data-testid="deliverable-file" onChange={(e) => { addFile(e.target.files?.[0]); e.target.value = ""; }} />
          <Btn kind="s" onClick={() => fileRef.current?.click()} testId="deliverable-file-button">{B5.fileButton}</Btn>
          {files.map((n) => (
            <span key={n} className="chip" data-testid="deliverable-chip">{n}{" "}
              <button type="button" className="btn g sm" aria-label={`${n} ${B5.fileRemove}`} onClick={() => setFiles((cur) => cur.filter((x) => x !== n))}>{B5.fileRemove}</button>
            </span>
          ))}
        </div>
        {formErr === "file" && <p className="ferr" role="alert" data-testid="file-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B5.fileBad}</span></p>}
        <p className="help">{B5.fileHelp}</p>
      </div>
      <div className="acts">
        <Btn kind="p" wide onClick={send} testId="deliverable-send">{B5.submitSend}</Btn>
        <Btn kind="s" wide onClick={() => { setForm(false); setFormErr(""); }} testId="deliverable-cancel">{B5.submitBack}</Btn>
      </div>
    </div>
  );

  return (
    <DetailFrame
      section="S5"
      top={<>{error}{sent && <Band testId="sent-note" text={B5.submitted} onClose={() => setSent(false)} />}{formBox}</>}
      confirm={askBox || undefined}
      buttons={buttons}
      cardHead={head}
      barNote={head}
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
