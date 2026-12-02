"use client";
// H-34 메시지 신고 검토(운영자). 정본: screens3.yaml H-34(S2, S3, states, drawn a), 05_계약_결제.md 05:137, 00 6절 120행, 하이파이 H-34-a.
// id가 없으면 신고 대기 목록(확인 항목 B6-1). 처리 종류는 [미확정 메시지 신고 처리]라 "처리 결과 기록"만 둔다(처리 완료 기록, 확인 항목 B6-6).
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ROUTES } from "@/app/routes";
import { Blocked, Btn, Pending, t } from "@/components/ui";
import { useRun } from "@/components/b4";
import { NoteBox, OpFrame, OpQueue, OpShell, useAsk } from "@/components/op";
import { B6 } from "@/copy/b6";
import { ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { pendingMessageReports } from "@/domain/operator";
import type { Db, Message } from "@/domain/types";

function projectOf(db: Db, m: Message): string {
  const [kind, tid] = m.thread.split(":");
  const pid = kind === "contract" ? db.contracts.find((c) => c.id === tid)?.projectId : db.applications.find((a) => a.id === tid)?.projectId;
  return db.projects.find((p) => p.id === pid)?.title ?? "";
}

function View() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { run, error } = useRun();
  const { setAsk, box } = useAsk();

  return (
    <OpShell>
      {({ db, me }) => {
        const name = (uid: string | null) => db.accounts.find((a) => a.id === uid)?.name ?? "";
        if (!id) {
          return (
            <OpQueue
              titleCopy="TX-H34-01"
              section="S2"
              rows={pendingMessageReports(db).map((m) => ({
                id: m.id, title: projectOf(db, m), href: ROUTES.opMessageReport(m.id),
                meta: [`${B6.sender}: ${name(m.senderId)}`, ymd(m.createdAt)],
              }))}
            />
          );
        }
        const m = db.messages.find((x) => x.id === id);
        if (!m) return <Blocked />;
        const open = m.reported;
        const back = <Btn kind="s" copy="TX-H32-18" wide href={ROUTES.opMessageReport()} testId="to-queue" />;
        const record = () => run((x, now) => E.handleMessageReport(x, me.id, m.id, now), () => router.push(ROUTES.opMessageReport()));

        const side = open ? (
          <>
            <div className="h3row"><h3 className="t-h3" data-copy="TX-H34-05">{t("TX-H34-05")}</h3></div>
            <div className="badges"><Pending id="메시지 신고 처리" /></div>
            <div className="acts">
              <Btn kind="p" copy="TX-H34-06" wide testId="record" onClick={() => setAsk({ label: "신고 처리 확인", title: B6.handleAsk, ok: B6.handleOk, onOk: record })} />
            </div>
          </>
        ) : (
          <>
            <NoteBox testId="done-note"><p>{B6.doneAlready}</p></NoteBox>
            {back}
          </>
        );

        return (
          <OpFrame
            section="S3"
            top={<>{box}{error}</>}
            side={side}
            main={
              <section className="sec" data-section="S2">
                <h2 className="t-h1" data-copy="TX-H34-01">{t("TX-H34-01")}</h2>
                <div className="sumrow"><span className="strong" data-testid="project-title">{projectOf(db, m)}</span></div>
                <dl className="kvs c2">
                  <div className="kv"><dt data-copy="TX-H34-02">{t("TX-H34-02")}</dt><dd>{name(m.senderId)}</dd></div>
                  <div className="kv"><dt data-copy="TX-H34-03">{t("TX-H34-03")}</dt><dd>{name(E.reporterOf(db, m))}</dd></div>
                </dl>
                <ol className="chat">
                  <li className="msg you">
                    <div className="bub" data-testid="reported-message">{m.body}</div>
                    <span className="meta">{ymd(m.createdAt)}</span>
                    {E.looksLikeDirectDeal(m.body) && <NoteBox warn testId="direct-warning"><p data-copy="TX-H34-04">{t("TX-H34-04")}</p></NoteBox>}
                  </li>
                </ol>
              </section>
            }
          />
        );
      }}
    </OpShell>
  );
}

export default function OperatorMessageReportPage() {
  return <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>;
}
