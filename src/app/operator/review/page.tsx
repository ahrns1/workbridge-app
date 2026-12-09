"use client";
// H-31 등록 검수(운영자). 정본: screens3.yaml H-31(S2~S4, extra_copy, states, drawn a~c), 02_프로젝트_등록.md 02:30-33, 02:58-59, 하이파이 H-31-a~c.
// id가 없으면 검수 대기 목록(확인 항목 B6-1). 통과는 화면 안 상태 변화(TX-H31-20, TX-H31-21), 보완 요청과 반려는 사유를 받아 보내고 대기 목록으로 간다.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Pending, t } from "@/components/ui";
import { useRun } from "@/components/b4";
import { FieldError } from "@/components/form";
import { NoteBox, OpFrame, OpQueue, OpShell, useAsk } from "@/components/op";
import { B6 } from "@/copy/b6";
import { budgetValue, ymd } from "@/domain/display";
import { pendingReviews } from "@/domain/operator";
import { PendingOrders } from "@/components/server";

function View() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const mode = sp.get("mode") === "supplement" ? "supplement" : sp.get("mode") === "reject" ? "reject" : "";
  const router = useRouter();
  const { run, error } = useRun();
  const { setAsk, box } = useAsk();
  const [form, setForm] = useState<"" | "supplement" | "reject">(mode);
  const [note, setNote] = useState("");
  const [err, setErr] = useState(false);
  const [passed, setPassed] = useState(false);

  return (
    <OpShell>
      {({ db }) => {
        if (!id) {
          return (
            <>
            <PendingOrders />
            <OpQueue
              titleCopy="TX-H31-01"
              rows={pendingReviews(db).map((p) => ({
                id: p.id, title: p.title, href: ROUTES.opReview(p.id),
                meta: [`${B6.by}: ${db.accounts.find((a) => a.id === p.clientId)?.name ?? ""}`, `${B6.submitted}: ${ymd(p.updatedAt)}`],
              }))}
            />
            </>
          );
        }
        const p = db.projects.find((x) => x.id === id);
        if (!p) return <Blocked />;
        const client = db.accounts.find((a) => a.id === p.clientId);
        const reviewing = p.status === "검수 중";
        const back = <Btn kind="s" copy="TX-H32-18" wide href={ROUTES.opReview()} testId="to-queue" />;
        const toQueue = () => router.push(ROUTES.opReview());

        const decide = (d: "보완 요청" | "반려") => {
          if (!note.trim()) return setErr(true);
          setErr(false);
          const body = note.trim();
          const send = () => run("reviewProject", { projectId: p.id, decision: d, note: body }, toQueue);
          if (d === "보완 요청") return send();
          setAsk({ label: "반려 확인", title: B6.rejectAsk, ok: t("TX-H31-17"), onOk: send });
        };
        const open = (m: "supplement" | "reject") => { setForm(m); setNote(""); setErr(false); };

        const budget = budgetValue(p.budget);
        const status = passed ? <Badge status="모집 중" copy="TX-H31-21" /> : reviewing ? <Badge status="검수 중" copy="TX-H31-02" /> : <Badge status={p.status} prefix="프로젝트" />;

        const side = passed ? (
          <>
            <NoteBox testId="passed-note"><p data-copy="TX-H31-20">{t("TX-H31-20")}</p></NoteBox>
            {back}
          </>
        ) : !reviewing ? (
          <>
            <NoteBox testId="done-note"><p>{B6.doneAlready}</p></NoteBox>
            {back}
          </>
        ) : form ? (
          <div className="form">
            <div className="fld">
              <label className="lab" htmlFor="op-note" data-copy={form === "supplement" ? "TX-H31-12" : "TX-H31-13"}>{t(form === "supplement" ? "TX-H31-12" : "TX-H31-13")}</label>
              <textarea id="op-note" className={`in ta${err ? " is-err" : ""}`} rows={4} value={note} aria-invalid={err || undefined} onChange={(e) => setNote(e.target.value)} />
              {err && <FieldError id="op-note" copy="TX-H31-19" />}
              <p className="help" data-copy="TX-H31-14">{t("TX-H31-14")}</p>
            </div>
            {form === "reject" && <NoteBox warn><p data-copy="TX-H31-15">{t("TX-H31-15")}</p></NoteBox>}
            <div className="acts">
              {form === "supplement"
                ? <Btn kind="p" copy="TX-H31-16" wide onClick={() => decide("보완 요청")} testId="send-supplement" />
                : <Btn kind="d" copy="TX-H31-17" wide onClick={() => decide("반려")} testId="confirm-reject" />}
              <Btn kind="g" copy="TX-H31-18" wide onClick={() => { setForm(""); setErr(false); }} testId="cancel-note" />
            </div>
          </div>
        ) : (
          <>
            <p className="note" data-copy="TX-H31-08">{t("TX-H31-08")}</p>
            <div className="acts">
              <Btn kind="p" copy="TX-H31-09" wide onClick={() => run("reviewProject", { projectId: p.id, decision: "통과", note: "" }, () => setPassed(true))} testId="pass" />
              <Btn kind="s" copy="TX-H31-10" wide onClick={() => open("supplement")} testId="supplement" />
              <Btn kind="d" copy="TX-H31-11" wide onClick={() => open("reject")} testId="reject" />
            </div>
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
                  <h2 className="t-h1" data-copy="TX-H31-01">{t("TX-H31-01")}</h2>
                  <div className="sumrow">{status}<span className="strong" data-testid="project-title">{p.title}</span></div>
                  <dl className="kvs c2">
                    <div className="kv"><dt data-copy="TX-H31-03">{t("TX-H31-03")}</dt><dd>{client?.name}</dd></div>
                    <div className="kv"><dt data-copy="TX-H31-04">{t("TX-H31-04")}</dt><dd>{ymd(p.updatedAt)}</dd></div>
                  </dl>
                  <div className="badges"><Pending id="검수 기한" /></div>
                </section>
                <section className="sec" data-section="S3">
                  <div className="card">
                    <dl className="kvs c1">
                      <div className="kv"><dt data-copy="TX-H31-05">{t("TX-H31-05")}</dt><dd>{[p.category, p.workType, p.skills.join(", ")].filter(Boolean).join(" / ")}</dd></div>
                      <div className="kv"><dt data-copy="TX-H31-06">{t("TX-H31-06")}</dt><dd style={{ whiteSpace: "pre-wrap" }}>{p.description}{p.fileNames.length > 0 ? `\n${p.fileNames.join(", ")}` : ""}</dd></div>
                      <div className="kv"><dt data-copy="TX-H31-07">{t("TX-H31-07")}</dt><dd className="cond">{[budget ? `${budget}원` : B6.budgetNone, p.period, p.workMode, `${B6.deadline} ${p.recruitDeadline}`].filter(Boolean).map((x, i, a) => <span key={i}><span style={{ whiteSpace: "nowrap" }}>{x}{i < a.length - 1 ? " /" : ""}</span>{" "}</span>)}</dd></div>
                    </dl>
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

export default function OperatorReviewPage() {
  return <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>;
}
