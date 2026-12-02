"use client";
// H-19 대화방. 정본: screens2.yaml H-19(S2~S4, extra_copy, states, actions), 05_계약_결제.md 단계 표 2행과 8행, 예외 "직거래 유도", 하이파이 H-19-a, b.
// 열쇠는 주소의 contract(계약 대화방) 또는 application(지원서 대화방)이다. 당사자가 아니면 TX-H19-07과 TX-CM-10(DD2-08).
// 직거래 경고 판정은 개발 참고 12절 S5: 전화번호, 계좌번호처럼 보이는 숫자, 이메일. 받은 메시지에는 경고와 "이 메시지 신고", 보낸 메시지에는 경고만 보인다(확인 항목 B4-10).
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Blocked, Btn, Empty, Header, Screen, Tx, t } from "@/components/ui";
import { ErrorBox, useRequireLogin, useRun } from "@/components/b4";
import { B4 } from "@/copy/b4";
import { useDb } from "@/data/useStore";
import { maskName, ymd } from "@/domain/display";
import * as E from "@/domain/engine";

function Room() {
  const params = useSearchParams();
  const contractId = params.get("contract");
  const applicationId = params.get("application");
  const thread = contractId ? `contract:${contractId}` : applicationId ? `application:${applicationId}` : "";
  const { db, me, ready } = useDb();
  const [body, setBody] = useState("");
  const [ack, setAck] = useState<"" | "sent" | "none">("");
  const { run, retry } = useRun();
  const endRef = useRef<HTMLLIElement>(null);
  useRequireLogin(ready, !!me);

  const count = db?.messages.filter((m) => m.thread === thread).length ?? 0;
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [count]);

  if (!ready || !db || !me) return <main className="wrap pg" />;

  // 대화방 기록: 계약 또는 지원서가 있어야 한다. 없으면 같은 안내(존재 여부를 드러내지 않는다)
  let parties: [string, string] | null = null;
  let projectId = "";
  try {
    if (thread) {
      parties = E.threadParties(db, thread);
      projectId = contractId ? E.getContract(db, contractId).projectId : E.getApplication(db, applicationId!).projectId;
    }
  } catch { parties = null; }
  if (!parties) return <Blocked />;
  if (!parties.includes(me.id)) {
    return (
      <main className="wrap pg" data-testid="blocked">
        <Empty title={<Tx id="TX-H19-07" />} action={<Btn kind="s" copy="TX-CM-10" href="/" />} />
      </main>
    );
  }
  const other = db.accounts.find((a) => a.id === parties!.find((x) => x !== me.id));
  const project = db.projects.find((p) => p.id === projectId);
  const messages = db.messages.filter((m) => m.thread === thread).sort((a, b) => a.createdAt - b.createdAt);

  const send = () => {
    const text = body.trim();
    if (!text) return;
    setBody("");
    setAck("");
    run((x, now) => E.sendMessage(x, me.id, thread, text, now));
  };
  const report = (id: string) => { setAck(""); run((x) => E.reportMessage(x, me.id, id)); };
  const reportAll = () => run((x) => E.reportThread(x, me.id, thread), (n) => setAck(n > 0 ? "sent" : "none"));
  const empty = body.trim() === "";
  const onKey = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } };

  return (
    <>
      <main className="wrap pg">
        <div className="stack">
          <div className="g12">
            <div className="s8 o2 stack">
              {retry && <ErrorBox onRetry={retry} />}
              <section className="sec" data-section="S2">
                <div className="rrow">
                  <div className="who">
                    <h2 className="t-h1" data-testid="chat-partner">{maskName(other?.name ?? "")}</h2>
                    <Link className="alink" href={ROUTES.project(projectId)} data-testid="chat-project">{project?.title}</Link>
                  </div>
                  <Btn kind="g" copy="TX-H19-01" onClick={reportAll} testId="report-thread" />
                </div>
                {ack && <p className="note" role="status" data-testid="report-ack">{ack === "sent" ? B4.reportAck : B4.reportNone}</p>}
              </section>
              <section className="sec" data-section="S3">
                {messages.length === 0 ? (
                  <Empty title={<Tx id="TX-H19-06" />} />
                ) : (
                  <ol className="chat" data-testid="messages">
                    {messages.map((m, i) => {
                      const mine = m.senderId === me.id;
                      const deal = E.looksLikeDirectDeal(m.body);
                      return (
                        <li key={m.id} ref={i === messages.length - 1 ? endRef : undefined} className={`msg ${mine ? "me" : "you"}`} data-testid="message" data-mine={mine ? "1" : "0"}>
                          <div className="bub">{m.body}</div>
                          <span className="meta">{ymd(m.createdAt)}</span>
                          {deal && (
                            <div className="box b-warn" role="alert" data-testid="deal-warning">
                              <TriangleAlert className="ic" aria-hidden="true" />
                              <div className="box-b">
                                <p data-copy="TX-H19-04">{t("TX-H19-04")}</p>
                                {!mine && (m.reported
                                  ? <p className="note" data-testid="message-reported">{B4.reportAck}</p>
                                  : <div><Btn kind="s" copy="TX-H19-05" onClick={() => report(m.id)} testId="report-message" /></div>)}
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
              <section className="sec wb-pc-only" data-section="S4">
                <div className="card">
                  <div className="sendrow">
                    <div className="fld grow">
                      <label className="lab" htmlFor="m-pc" data-copy="TX-H19-02">{t("TX-H19-02")}</label>
                      <textarea id="m-pc" className="in ta sm" rows={2} value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={onKey} data-testid="body-pc" />
                    </div>
                    <Btn kind="p" copy="TX-H19-03" onClick={send} disabled={empty} testId="send-pc" />
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <div className="mbar wb-mo-only" data-section="S4">
        <div className="bar-b split">
          <label className="sr" htmlFor="m-mo" data-copy="TX-H19-02">{t("TX-H19-02")}</label>
          <input id="m-mo" className="in grow" type="text" value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={onKey} data-testid="body-mo" />
          <Btn kind="p" copy="TX-H19-03" onClick={send} disabled={empty} testId="send-mo" />
        </div>
      </div>
    </>
  );
}

export default function ChatPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Room /></Suspense>
    </Screen>
  );
}
