"use client";
// 묶음 6 운영자 화면(H-31~H-34) 공용 부품: 권한 틀, 본문과 오른쪽 판정 카드, 확인 상자, 안내 상자, 대기 목록.
import { Info, TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Blocked, Btn, Confirm, Empty, Header, Screen, Tx } from "@/components/ui";
import { useConfirmFocus, useRequireLogin } from "@/components/b4";
import { B6 } from "@/copy/b6";
import { useDb } from "@/data/useStore";
import type { Account, Db } from "@/domain/types";

/**
 * 운영자 화면 틀. 로그인하지 않았으면 로그인 유도(H-27), 운영자가 아니면 TX-OP-07과 HOME으로 가기(states 권한 없음)를 보인다.
 * 헤더는 운영자 헤더(로그인한 사람이 운영자일 때 Header가 바꿔 그린다).
 */
export function OpShell({ children }: { children: (a: { db: Db; me: Account }) => ReactNode }) {
  const { db, me, ready } = useDb();
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <Screen><Header /><main className="wrap pg" /></Screen>;
  if (me.role !== "operator") return <Screen><Header /><Blocked copy="TX-OP-07" /></Screen>;
  return <Screen><Header />{children({ db, me })}</Screen>;
}

/** 본문 8열 + 오른쪽 4열 따라오는 판정 카드(하이파이 운영자 화면 틀). 모바일은 카드를 본문 아래에 쌓는다. */
export function OpFrame({ top, main, side, section = "S4" }: { top?: ReactNode; main: ReactNode; side: ReactNode; section?: string }) {
  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="g12">
          <div className="s8 stack">{top}{main}</div>
          <aside className="s4 op-side">
            <section className="sec" data-section={section}>
              <div className="card sticky">{side}</div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

/** 안내 상자(하이파이 "box b-info" 또는 "box b-warn") */
export function NoteBox({ children, warn, testId }: { children: ReactNode; warn?: boolean; testId?: string }) {
  const Icon = warn ? TriangleAlert : Info;
  return (
    <div className={`box ${warn ? "b-warn" : "b-info"}`} role="status" data-testid={testId}>
      <Icon className="ic" aria-hidden="true" /><div className="box-b">{children}</div>
    </div>
  );
}

export interface AskSpec { label: string; title: string; ok: string; onOk: () => void }

/** 되돌릴 수 없는 판정의 확인 상자(CP-10, 개발 참고 10절). 열리면 화면 가운데로 올리고 초점을 준다. */
export function useAsk() {
  const [ask, setAsk] = useState<AskSpec | null>(null);
  const ref = useConfirmFocus(ask);
  const box = ask && (
    <div ref={ref} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
      <Confirm label={ask.label} title={ask.title}>
        <Btn kind="d" wide onClick={() => { const a = ask; setAsk(null); a.onOk(); }} testId="confirm-ok">{ask.ok}</Btn>
        <Btn kind="s" wide onClick={() => setAsk(null)} testId="confirm-back">{B6.back}</Btn>
      </Confirm>
    </div>
  );
  return { setAsk, box };
}

export interface QueueRow { id: string; title: string; meta: string[]; href: string }

/** 운영자 대기 목록(확인 항목 B6-1): 각 운영자 화면을 id 없이 열면 보인다. 한 줄에 한 건과 "열기". */
export function OpQueue({ titleCopy, rows, section = "S2" }: { titleCopy: string; rows: QueueRow[]; section?: string }) {
  return (
    <main className="wrap pg" data-testid="op-queue">
      <div className="stack">
        <div className="g12">
          <div className="s8 o2 stack">
            <section className="sec" data-section={section}>
              <h2 className="t-h1"><Tx id={titleCopy} /></h2>
              <p className="meta" data-testid="queue-count">{B6.queueCount.replace("{n}", String(rows.length))}</p>
              {rows.length === 0 ? (
                <Empty title={B6.queueEmpty} />
              ) : (
                <div className="plist">
                  {rows.map((r) => (
                    <div key={r.id} className="card" data-testid="queue-row" data-id={r.id}>
                      <p className="strong">{r.title}</p>
                      <p className="meta">{r.meta.map((m, i) => <span key={m}><span style={{ whiteSpace: "nowrap" }}>{m}{i < r.meta.length - 1 ? " /" : ""}</span>{" "}</span>)}</p>
                      <div className="frow"><Btn kind="s" href={r.href} testId={`open-${r.id}`}>{B6.open}</Btn></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

