"use client";
// 공통 부품 CP-01~CP-14. 마크업과 클래스 이름은 하이파이 갤러리(hifi.html, components.html)와 같게 둔다.
// 스타일은 src/styles/hifi.gen.css(하이파이 CSS를 변환한 생성물)가 맡는다.

import { CircleCheck, CircleDot, CircleMinus, Clock, Info, TriangleAlert, Check, Bell, Menu } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { COPY, PENDING } from "@/copy/model.gen";

// ---------- 문구 ----------

/** 문구 ID로 하이파이 글을 가져온다. 없는 ID는 개발 중에 바로 드러나도록 ID를 대괄호로 보인다. */
export function t(id: string): string {
  return COPY[id] ?? `[${id}]`;
}

/** 문구 ID를 단 글. 시험이 data-copy 속성으로 화면 글과 문구 표를 대조한다. */
export function Tx({ id, as: As = "span", className }: { id: string; as?: "span" | "p" | "h1" | "h2" | "h3" | "strong"; className?: string }) {
  return <As className={className} data-copy={id}>{t(id)}</As>;
}

// ---------- CP-01 버튼 ----------

export type BtnKind = "p" | "s" | "g" | "d";
interface BtnProps {
  kind?: BtnKind; copy?: string; children?: ReactNode; onClick?: () => void; href?: string;
  wide?: boolean; small?: boolean; busy?: boolean; type?: "button" | "submit"; testId?: string;
}
export function Btn({ kind = "p", copy, children, onClick, href, wide, small, busy, type = "button", testId }: BtnProps) {
  const cls = ["btn", kind, wide && "wide", small && "sm"].filter(Boolean).join(" ");
  const label = busy ? t("TX-CM-03") : children ?? (copy ? t(copy) : "");
  const common = { className: cls, "data-copy": busy ? "TX-CM-03" : copy, "data-testid": testId };
  if (href && !busy) return <Link href={href} {...common}>{label}</Link>;
  return (
    <button type={type} {...common} onClick={busy ? undefined : onClick} aria-busy={busy || undefined} aria-disabled={busy || undefined}>
      {label}
    </button>
  );
}

// ---------- CP-02 상태 표지 ----------

type Tone = "accent" | "attention" | "success" | "danger" | "neutral";
/** 디자인가이드 5.1 상태 색 배정표 */
const TONE: Record<string, Tone> = {
  "모집 중": "accent", "진행 중": "accent",
  "검수 중": "attention", "보완 요청": "attention", "모집 마감": "attention", "계약 중": "attention",
  "제출됨": "attention", "선정": "attention", "서명 대기": "attention", "결제 대기": "attention", "완료 승인 대기": "attention",
  "완료": "success", "계약 성립": "success",
  "분쟁": "danger",
  "임시 저장": "neutral", "반려": "neutral", "무지원 종료": "neutral", "프로젝트 취소": "neutral", "계약 불성립": "neutral",
  "미선정": "neutral", "지원 취소": "neutral", "지원 종료": "neutral", "계약 취소": "neutral",
};
const TONE_ICON = { accent: CircleDot, attention: Clock, success: CircleCheck, danger: TriangleAlert, neutral: CircleMinus };

export function Badge({ status, prefix }: { status: string; prefix?: string }) {
  const tone = TONE[status] ?? "neutral";
  const Icon = TONE_ICON[tone];
  return (
    <span className={`badge r-${tone}`} data-status={status}>
      <Icon className="ic" aria-hidden="true" />
      {prefix ? `${prefix}: ${status}` : status}
    </span>
  );
}

// ---------- CP-03 계약 진행 타임라인 ----------

const TL_STEPS = ["서명 대기", "결제 대기", "진행 중", "완료 승인 대기", "완료"] as const;
export function Timeline({ current, items }: { current: string; items?: Partial<Record<(typeof TL_STEPS)[number], ReactNode>> }) {
  const idx = TL_STEPS.indexOf(current as never);
  return (
    <ol className="tl" aria-label="계약 진행">
      {TL_STEPS.map((s, i) => {
        const state = idx < 0 ? "later" : i < idx ? "done" : i === idx ? "now" : "later";
        return (
          <li key={s} className={state} aria-current={state === "now" ? "step" : undefined}>
            <span className="dot">{state === "done" ? <Check className="ic" aria-hidden="true" /> : i + 1}</span>
            <div>
              <div className="name">{s} {state === "now" && <Badge status={s} />}</div>
              {items?.[s] && <div className="sub">{items[s]}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** 위험 상자(하이파이 "box b-risk"). 분쟁일 때 타임라인 위에 둔다(디자인가이드 5.2). */
export function RiskBox({ children }: { children: ReactNode }) {
  return <div className="box b-risk" role="alert"><TriangleAlert className="ic" aria-hidden="true" /><div className="box-b">{children}</div></div>;
}

// ---------- CP-04 단계 표시기 ----------

export function Steps({ names, current, label }: { names: string[]; current: number; label: string }) {
  return (
    <>
      <ol className="steps wb-pc-only" aria-label={label}>
        {names.map((n, i) => (
          <li key={n} className={i + 1 < current ? "done" : i + 1 === current ? "now" : undefined} aria-current={i + 1 === current ? "step" : undefined}>
            <span className="n" aria-hidden="true">{i + 1}</span>{n}
          </li>
        ))}
      </ol>
      <div className="mstep wb-mo-only">
        <div className="t">{current}/{names.length} {names[current - 1]}</div>
        <div className="bar" role="progressbar" aria-valuemin={1} aria-valuemax={names.length} aria-valuenow={current} aria-label={label}>
          <span style={{ width: `${Math.round((current / names.length) * 100)}%` }} />
        </div>
      </div>
    </>
  );
}

// ---------- CP-05 입력칸, CP-06 선택 카드 ----------

/** 입력칸 묶음. 오류가 있으면 입력칸에 className="in is-err", aria-invalid, aria-describedby={`${id}-e`}를 다는 것은 호출하는 쪽이 한다(하이파이 마크업). */
export function Field({ id, label, error, help, children }: { id: string; label: ReactNode; error?: string; help?: ReactNode; children: ReactNode }) {
  return (
    <div className="fld">
      <label className="lab" htmlFor={id}>{label}</label>
      {children}
      {error && <p className="ferr" id={`${id}-e`}><TriangleAlert className="ic" aria-hidden="true" /><span data-copy={error}>{t(error)}</span></p>}
      {help && <p className="help">{help}</p>}
    </div>
  );
}

export function Choices<T extends string>({ name, options, value, onChange, column }: { name: string; options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; column?: boolean }) {
  return (
    <div className={`choices${column ? " col" : ""}`}>
      {options.map((o) => (
        <label key={o.value} className={`choice${o.value === value ? " is-on" : ""}`}>
          <input className="sr" type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span className="mark"><Check className="ic" aria-hidden="true" /></span>
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

// ---------- CP-08 고정 행동 영역 ----------

export function Actions({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return <div className="acts">{children}{note && <p className="note">{note}</p>}</div>;
}

// ---------- CP-09 안내 띠 ----------

export function Band({ text, action, onClose }: { text: ReactNode; action?: ReactNode; onClose?: () => void }) {
  return (
    <section className="sec band-w">
      <div className="band" role="status">
        <Info className="ic" aria-hidden="true" />
        <p className="band-t">{text}</p>
        <div className="band-a">{action}{onClose && <Btn kind="g" copy="TX-CM-07" onClick={onClose} />}</div>
      </div>
    </section>
  );
}

// ---------- CP-10 화면 안 확인 상자 ----------

export function Confirm({ label, title, body, children }: { label: string; title: ReactNode; body?: ReactNode; children: ReactNode }) {
  return (
    <div className="confirm" role="group" aria-label={label}>
      <p className="strong">{title}</p>
      {body && <p>{body}</p>}
      <div className="acts">{children}</div>
    </div>
  );
}

// ---------- CP-11 금액 표 ----------

export const won = (n: number | null | undefined) => (n === null || n === undefined ? "" : `${n.toLocaleString("ko-KR")}원`);

export function AmountTable({ rows }: { rows: { label: string; value: ReactNode; total?: boolean }[] }) {
  return (
    <table className="amt">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className={r.total ? "total" : undefined}><th scope="row">{r.label}</th><td className="num">{r.value}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------- CP-12 빈 화면 ----------

export function Empty({ title, body, action }: { title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return <div className="empty"><p className="empty-t">{title}</p>{body && <p>{body}</p>}{action}</div>;
}

// ---------- CP-13 헤더 ----------

export type HeaderKind = "guest" | "client" | "partner" | "operator";
export function Header({ kind, unread = 0, onMenu }: { kind: HeaderKind; unread?: number; onMenu?: () => void }) {
  const menu =
    kind === "client" ? [["TX-GH-01", "/projects/new/"], ["TX-GH-02", "/me/projects/"]]
    : kind === "partner" ? [["TX-GH-06", "/projects/"], ["TX-GH-07", "/me/applications/"]]
    : [];
  return (
    <header className="gh">
      <div className="gh-in">
        <Link className="logo" href="/">워크브릿지</Link>
        {kind === "guest" ? (
          <nav className="gn wb-pc-only" aria-label="HOME 메뉴">
            <Link className="nl" href="/projects/new/">프로젝트 등록하기</Link>
            <Link className="nl" href="/projects/">프로젝트 찾기</Link>
            <Link className="nl" href="/guide/">이용 방법</Link>
            <Link className="nl" href="/safety/">안전 거래</Link>
            <Link className="nl" href="/faq/">자주 묻는 질문</Link>
          </nav>
        ) : (
          <nav className="gn wb-pc-only" aria-label="주 메뉴">
            {menu.map(([id, href]) => <Link key={id} className="nl" href={href} data-copy={id}>{t(id)}</Link>)}
          </nav>
        )}
        <div className="gr">
          {kind === "guest" ? (
            <>
              <Link className="btn g sm wb-pc-only" href="/login/">로그인</Link>
              <Link className="btn p sm" href="/signup/">가입하기</Link>
              <button type="button" className="nl wb-mo-only" onClick={onMenu} data-copy="TX-GH-05"><Menu className="ic" aria-hidden="true" />{t("TX-GH-05")}</button>
            </>
          ) : (
            <>
              <Link className="nl" href="/notifications/" data-copy="TX-GH-03"><Bell className="ic" aria-hidden="true" />{t("TX-GH-03")}{unread > 0 && <span className="udot" aria-label={`읽지 않은 알림 ${unread}개`} />}</Link>
              <button type="button" className="nl wb-pc-only" onClick={onMenu} data-copy="TX-GH-04">{t("TX-GH-04")}</button>
              <button type="button" className="nl wb-mo-only" onClick={onMenu} data-copy="TX-GH-05"><Menu className="ic" aria-hidden="true" />{t("TX-GH-05")}</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

// ---------- CP-14 미확정 표지 ----------

export function Pending({ id }: { id: string }) {
  return <span className="pend" data-pending={id}>{PENDING[id] ?? `[미확정 ${id}]`}</span>;
}

// ---------- 이번 판 전용 ----------

/** 테스트 데이터판 띠: 모든 화면 위쪽에 늘 보인다(기획 5절 7항). */
export function TestBanner() {
  return (
    <div className="wb-test-banner" role="note" data-testid="test-banner">
      테스트 데이터판: 실제 결제와 실제 저장 없음
    </div>
  );
}

/** 이번 판에서 만들지 않는 화면으로 가는 연결 */
export function Preparing({ what }: { what: string }) {
  return (
    <main className="wrap pg">
      <Empty title="이번 판에서 준비 중입니다." body={`${what} 화면은 다음 판에서 만듭니다. 테스트 데이터판은 핵심 흐름(등록, 지원, 선정, 계약, 모의 결제)까지 동작합니다.`} action={<Btn kind="s" copy="TX-CM-10" href="/" />} />
    </main>
  );
}
