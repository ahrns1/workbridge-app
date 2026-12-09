"use client";
// 묶음 4 화면(H-06~H-10, H-19, H-25) 공용 부품: 명령 실행 도우미, 서버 오류 상자, 오른쪽 행동 카드와 모바일 고정 띠, 계약 진행 타임라인.
import { Calendar, Check, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Btn, Pending, Tx, t, type BtnKind } from "@/components/ui";
import * as R from "@/data/repository";
import { ymd } from "@/domain/display";
import type { Contract, Db } from "@/domain/types";
import type { ArgsOf, CommandName, ResultOf } from "@/domain/commands";

/** 로그인하지 않았으면 로그인 유도 화면으로 보낸다(04 예외 1행, 개발 참고 6절). */
export function useRequireLogin(ready: boolean, signedIn: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (ready && !signedIn) router.replace(ROUTES.loginRequired());
  }, [ready, signedIn, router]);
}

/** 명령 실행. 실패하면 서버 오류 상자(TX-CM-04, TX-CM-01 다시 불러오기)가 같은 명령을 다시 실행한다. */
/**
 * 명령 실행 도우미(설계 09 문서 5절). 명령 이름과 인자를 R.exec로 보낸다(브라우저판, 서버판 같음).
 * 기다리는 동안 busy가 참이다. 실패하면 오류 상자(TX-CM-04)와 다시 시도 버튼을 보인다.
 */
export function useRun() {
  const [retry, setRetry] = useState<null | (() => void)>(null);
  const [busy, setBusy] = useState(false);
  const run = <N extends CommandName,>(name: N, args: ArgsOf<N>, after?: (r: ResultOf<N>) => void) => {
    setRetry(null);
    setBusy(true);
    R.exec(name, args).then(
      (r) => { setBusy(false); after?.(r); },
      () => { setBusy(false); setRetry(() => () => run(name, args, after)); },
    );
  };
  return { run, retry, busy, error: retry ? <ErrorBox onRetry={retry} /> : null };
}

export function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="box b-risk" role="alert" data-testid="detail-error">
      <TriangleAlert className="ic" aria-hidden="true" />
      <div className="box-b"><p><Tx id="TX-CM-04" /></p><Btn kind="s" copy="TX-CM-01" onClick={onRetry} /></div>
    </div>
  );
}

/**
 * 확인 상자가 열리면 화면 가운데로 올리고 초점을 준다(개발 참고 10절). 모바일 아래 고정 띠가 아래 요소를 덮지 않게 한다.
 * DetailFrame은 PC 카드와 모바일 띠에 같은 확인 상자를 한 번씩 그리고 폭으로 숨긴다. 그래서 상자 여러 개를 받아 보이는 것에 초점을 준다.
 */
export function useConfirmFocus(open: unknown) {
  const nodes = useRef(new Set<HTMLDivElement>());
  const ref = useCallback((node: HTMLDivElement | null) => { if (node) nodes.current.add(node); }, []);
  useEffect(() => {
    if (!open) return;
    const live = [...nodes.current].filter((n) => n.isConnected);
    nodes.current = new Set(live);
    const visible = live.filter((n) => n.getClientRects().length > 0);
    const target = visible.at(-1) ?? live.at(-1);
    target?.scrollIntoView?.({ block: "center" });
    target?.focus();
  }, [open]);
  return ref;
}

export interface SideBtn {
  key: string; kind: BtnKind; copy?: string; label?: string; onClick?: () => void; href?: string; testId?: string; disabled?: boolean; busy?: boolean;
}

const sideBtn = (b: SideBtn, wide: boolean) => (
  <Btn key={b.key} kind={b.kind} copy={b.copy} wide={wide} onClick={b.onClick} href={b.href} testId={b.testId} disabled={b.disabled} busy={b.busy}>{b.copy ? undefined : b.label}</Btn>
);

/**
 * 본문 8열 + 오른쪽 4열 따라오는 카드(하이파이 detail 틀). PC는 오른쪽 카드에 버튼 전부와 글,
 * 모바일은 화면 아래 고정 띠에 앞 버튼 두 개, 본문 끝에 나머지 버튼과 글을 둔다(H-03과 같은 방식).
 * confirm이 있으면(하이파이 6.4 패턴) PC는 카드 안 버튼 자리를, 모바일은 아래 고정 띠 자리를 확인 상자가 대신한다. 원래 버튼은 숨긴다.
 * barNote는 모바일 아래 고정 띠 안 버튼 위의 글이다(H-10-b와 H-10-e 안내). PC 카드에는 cardHead로 따로 둔다.
 * top은 본문 단 위쪽(오류 상자), head는 PC 카드 안과 모바일 본문 끝 버튼 위의 글(headCardMo면 모바일에서도 카드 안, 하이파이 H-20 모바일), cardHead는 PC 카드 안에만 두는 글, barHead는 모바일 띠 안 버튼 앞의 부품(예: 결제 금액).
 */
export function DetailFrame({ top, confirm, main, buttons, head, headCardMo, cardHead, barNote, leadNote, notes, section, bar, barMax = 2 }: {
  top?: ReactNode; confirm?: ReactNode | false; main: ReactNode; buttons: SideBtn[]; head?: ReactNode; headCardMo?: boolean; cardHead?: ReactNode; barNote?: ReactNode; leadNote?: ReactNode; notes?: ReactNode; section: string; bar?: ReactNode; barMax?: number;
}) {
  const barButtons = buttons.slice(0, barMax);
  const rest = buttons.slice(barMax);
  const hasSide = buttons.length > 0 || !!confirm || !!head || !!cardHead || !!notes || !!leadNote;
  return (
    <>
      <main className="wrap pg">
        <div className="stack">
          <div className="g12">
            <div className="s8 stack">
              {top}
              {main}
              {((!confirm && rest.length > 0) || notes || head || leadNote) && (
                <section className="sec wb-mo-only" data-section={`${section}-행동`}>
                  {headCardMo && head ? <div className="card">{head}</div> : head}
                  {/* leadNote: 모바일에서 본문 끝 버튼 위에 두는 안내(H-08-d 하이파이: 고치기 안내 다음 계약 취소). PC는 notes 앞 */}
                  {leadNote}
                  {!confirm && rest.length > 0 && <div className="acts">{rest.map((b) => sideBtn(b, true))}</div>}
                  {notes}
                </section>
              )}
            </div>
            {hasSide && (
              <aside className="s4 wb-pc-only">
                <section className="sec" data-section={section}>
                  <div className="card sticky">
                    {head}
                    {cardHead}
                    {confirm || (buttons.length > 0 && <div className="acts">{buttons.map((b) => sideBtn(b, true))}</div>)}
                    {leadNote}
                    {notes}
                  </div>
                </section>
              </aside>
            )}
          </div>
        </div>
      </main>
      {(barButtons.length > 0 || bar || barNote || confirm) && (
        <div className="mbar wb-mo-only" data-section={section}>
          {!confirm && barNote}
          {confirm || <div className={`bar-b${bar ? " split" : ""}`}>{bar}{barButtons.map((b) => sideBtn(b, false))}</div>}
        </div>
      )}
    </>
  );
}

// ---------- CP-03 계약 진행 타임라인(날짜와 미확정 표지가 붙는 하이파이 모양) ----------

const STEPS = [
  ["서명 대기", "TX-H08-05"], ["결제 대기", "TX-H08-06"], ["진행 중", "TX-H08-07"], ["완료 승인 대기", "TX-H08-08"], ["완료", "TX-H08-09"],
] as const;
const NOW_INDEX: Record<string, number> = { "서명 대기": 0, "결제 대기": 1, "진행 중": 2, "분쟁": 2, "완료 승인 대기": 3, "완료": 5 };

const lastAt = (c: Contract, event: string) => [...c.history].reverse().find((h) => h.event === event)?.at;

/** 단계마다 지난 날짜. 기록이 없는 단계는 날짜를 보이지 않는다(예시 데이터가 직접 적은 상태). */
function stepDates(c: Contract, db: Db): (number | undefined)[] {
  const paid = db.payments.filter((p) => p.contractId === c.id && p.result === "성공").at(-1)?.at;
  const approved = lastAt(c, "완료 승인");
  return [c.bothSignedAt ?? undefined, paid, lastAt(c, "결과물 제출"), approved, approved];
}

export function ContractTimeline({ c, db }: { c: Contract; db: Db }) {
  const now = NOW_INDEX[c.status] ?? 0;
  const dates = stepDates(c, db);
  const cal = <Calendar className="ic" aria-hidden="true" />;
  return (
    <ol className="tl" aria-label="계약 진행" data-testid="timeline">
      {STEPS.map(([name, copy], i) => {
        const state = i < now ? "done" : i === now ? "now" : "later";
        return (
          <li key={name} className={state} aria-current={state === "now" ? "step" : undefined} data-step={name}>
            <span className="dot">{state === "done" ? <Check className="ic" aria-hidden="true" /> : i + 1}</span>
            <div>
              <div className="name"><span data-copy={copy}>{t(copy)}</span>{state === "now" && <>{" "}<Badge status={name} copy={copy} /></>}</div>
              {state === "done" && dates[i] !== undefined && <div className="sub">{cal}{ymd(dates[i]!)}</div>}
              {state === "now" && <div className="sub">{cal}<Pending id="기한" /></div>}
              {state === "now" && i <= 1 && <div className="sub"><Pending id="D-01" /></div>}
              {state === "now" && i === 3 && <div className="sub"><Pending id="수정 요청" /></div>}
              {state === "later" && i === 3 && now === 2 && <div className="sub"><Pending id="수정 요청" /></div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
