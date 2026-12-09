"use client";
// 공통 부품 CP-01~CP-14. 마크업과 클래스 이름은 하이파이 갤러리(hifi.html, components.html)와 같게 둔다.
// 스타일은 src/styles/hifi.gen.css(하이파이 CSS를 변환한 생성물)가 맡는다.

import { CircleCheck, CircleDot, CircleMinus, Clock, Info, TriangleAlert, Check, Bell, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { COPY, LANDING, LANDING_CARD, PENDING } from "@/copy/model.gen";
import { ROUTES, ctaHref } from "@/app/routes";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { budgetValue, dday, fill, splitLabel } from "@/domain/display";
import type { Account, Project } from "@/domain/types";
import { SV } from "@/copy/server";

// ---------- 문구 ----------

/**
 * 문구 ID로 하이파이 글을 가져온다. 없는 ID는 개발 중에 바로 드러나도록 ID를 대괄호로 보인다.
 * TX-로 시작하면 하이파이 모델 문구, LD-로 시작하면 랜딩 글(landing.yaml, 구역 ID와 블록 순번)이다.
 * 랜딩 글 앞의 "[안내] " 머리말은 와이어프레임 표지라 화면에서 뗀다(하이파이 H-01-c, H-01-e와 같다).
 */
export function t(id: string): string {
  const s = COPY[id] ?? LANDING[id];
  if (s === undefined) return `[${id}]`;
  return id.startsWith("LD-") ? s.replace(/^\[안내\]\s*/, "") : s;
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
  /** 비활성(디자인가이드 1.2): 점선 테두리, aria-disabled. 누르면 아무 일도 없다. 이유 글은 호출하는 쪽이 붙인다 */
  disabled?: boolean;
}
export function Btn({ kind = "p", copy, children, onClick, href, wide, small, busy, type = "button", testId, disabled }: BtnProps) {
  const cls = ["btn", kind, wide && "wide", small && "sm", disabled && "dis"].filter(Boolean).join(" ");
  const label = busy ? t("TX-CM-03") : children ?? (copy ? t(copy) : "");
  const common = { className: cls, "data-copy": busy ? "TX-CM-03" : copy, "data-testid": testId };
  if (disabled) return <button type="button" {...common} aria-disabled="true">{label}</button>;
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

/** copy를 주면 하이파이 문구(예: TX-H16-05 "프로젝트: 모집 중")를 그대로 보이고 data-copy를 단다. */
export function Badge({ status, prefix, copy }: { status: string; prefix?: string; copy?: string }) {
  const tone = TONE[status] ?? "neutral";
  const Icon = TONE_ICON[tone];
  return (
    <span className={`badge r-${tone}`} data-status={status} data-copy={copy}>
      <Icon className="ic" aria-hidden="true" />
      {copy ? t(copy) : prefix ? `${prefix}: ${status}` : status}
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

export function Band({ text, action, onClose, section, testId }: { text: ReactNode; action?: ReactNode; onClose?: () => void; section?: string; testId?: string }) {
  return (
    <section className="sec band-w" data-section={section} data-testid={testId}>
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

/** 금액 문자열(예: "3,000,000~4,000,000")은 숫자 중간에서 줄바뀜하지 않는다. 범위는 "~" 뒤에서만 줄바뀜을 허용한다. */
export function Nobreak({ text }: { text: string }) {
  const parts = text.split("~");
  return (
    <>
      {parts.map((s, i) => (
        <span key={i} style={{ whiteSpace: "nowrap" }}>{s}{i < parts.length - 1 ? <>~<wbr /></> : null}</span>
      ))}
    </>
  );
}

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

// ---------- 화면 틀 ----------

/** 앱 최상위 틀(하이파이 .frame). 랜딩 화면(H-01, H-11~H-13)은 land를 켜서 바닥글을 화면 아래에 붙인다(O-11). */
export function Screen({ land, children }: { land?: boolean; children: ReactNode }) {
  return <div className={land ? "app land" : "app"}>{children}</div>;
}

// ---------- CP-13 헤더 ----------

type MenuItem = { copy: string; href?: string; onClick?: () => void; testId?: string };

/** 내 메뉴 항목(하이파이 2차 펼친 메뉴, AQ-01 A, D2-03 가) */
function myMenu(me: Account, onLogout: () => void): MenuItem[] {
  const common: MenuItem[] = [
    { copy: "TX-GM-05", href: ROUTES.reviews },
    { copy: "TX-GM-06", href: ROUTES.notificationSettings },
    { copy: "TX-GM-07", onClick: onLogout, testId: "logout" },
  ];
  if (me.role === "client") return [{ copy: "TX-GM-01", href: ROUTES.myProjects }, ...common];
  if (me.role === "partner") return [{ copy: "TX-GM-02", href: ROUTES.myApplications() }, { copy: "TX-GM-03", href: ROUTES.favorites }, { copy: "TX-GM-04", href: ROUTES.settlements }, ...common];
  return [common[2]];
}

/**
 * 헤더. nav="landing"은 HOME 메뉴(landing.yaml L-01, 로그인 상태는 O-01), nav="role"은 역할 헤더(screens.yaml headers).
 * 로그인하지 않은 사람에게는 어느 화면이든 HOME 비로그인 L-01을 보인다(H-03-e).
 */
export function Header({ nav = "role" }: { nav?: "landing" | "role" }) {
  const { db, me } = useDb();
  const router = useRouter();
  const [open, setOpen] = useState<"" | "dd" | "mfull">("");
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(""); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const unread = me && db ? db.notifications.filter((n) => n.userId === me.id && !n.readAt).length : 0;
  const logout = () => { setOpen(""); R.logout(); router.push(ROUTES.home); };
  const close = () => setOpen("");
  if (me?.role === "operator") return <OperatorHeader onLogout={logout} />;

  const landingNav: MenuItem[] = [
    { copy: "LD-L-01-2", href: ctaHref("B-01", me) },
    { copy: "LD-L-01-3", href: ctaHref("B-02", me) },
    { copy: "LD-L-01-4", href: ROUTES.guide },
    { copy: "LD-L-01-5", href: ROUTES.safety },
    { copy: "LD-L-01-6", href: ROUTES.faq },
  ];
  const roleNav: MenuItem[] =
    me?.role === "client" ? [{ copy: "TX-GH-01", href: ctaHref("B-01", me) }, { copy: "TX-GH-02", href: ROUTES.myProjects }]
    : me?.role === "partner" ? [{ copy: "TX-GH-06", href: ROUTES.projects() }, { copy: "TX-GH-07", href: ROUTES.myApplications() }]
    : [];
  const pcNav = !me || nav === "landing" ? landingNav : roleNav;
  // 모바일 메뉴: 비회원은 HOME 메뉴 5개와 로그인(landing L-01 mobile). 회원은 랜딩 화면이면 HOME 메뉴와 내 메뉴, 역할 화면이면 내 메뉴(하이파이 2차 모바일 펼침).
  const mobileItems: MenuItem[] = !me
    ? [...landingNav, { copy: "LD-L-01-7", href: ROUTES.login() }]
    : [...(nav === "landing" ? landingNav : []), ...myMenu(me, logout)];

  const item = (m: MenuItem, cls: string) =>
    m.href
      ? <Link key={m.copy} className={cls} href={m.href} data-copy={m.copy} onClick={close}>{t(m.copy)}</Link>
      : <button key={m.copy} type="button" className={cls} data-copy={m.copy} onClick={m.onClick} data-testid={m.testId}>{t(m.copy)}</button>;

  return (
    <>
      <header className="gh" data-section="L-01">
        <div className="gh-in">
          <Link className="logo" href={ROUTES.home} data-copy="LD-L-01-1">{t("LD-L-01-1")}</Link>
          {pcNav.length > 0 && (
            <nav className="gn wb-pc-only" aria-label={!me || nav === "landing" ? "HOME 메뉴" : "주 메뉴"}>{pcNav.map((m) => item(m, "nl"))}</nav>
          )}
          <div className="gr">
            {!me ? (
              <>
                <Link className="btn g wb-pc-only" href={ROUTES.login()} data-copy="LD-L-01-7">{t("LD-L-01-7")}</Link>
                <Link className="btn p wb-pc-only" href={ROUTES.signup} data-copy="LD-L-01-8">{t("LD-L-01-8")}</Link>
                <Link className="btn p sm wb-mo-only" href={ROUTES.signup} data-copy="LD-L-01-8">{t("LD-L-01-8")}</Link>
              </>
            ) : (
              <>
                <Link className="nl" href={ROUTES.notifications} data-copy="TX-GH-03"><Bell className="ic" aria-hidden="true" />{t("TX-GH-03")}{unread > 0 && <span className="udot" aria-label={`읽지 않은 알림 ${unread}개`} />}</Link>
                <button type="button" className="nl wb-pc-only" aria-expanded={open === "dd"} aria-haspopup="menu" onClick={() => setOpen(open === "dd" ? "" : "dd")} data-copy="TX-GH-04">{t("TX-GH-04")}</button>
              </>
            )}
            <button type="button" className="nl wb-mo-only" aria-expanded={open === "mfull"} aria-haspopup="menu" onClick={() => setOpen(open === "mfull" ? "" : "mfull")} data-copy="TX-GH-05"><Menu className="ic" aria-hidden="true" />{t("TX-GH-05")}</button>
          </div>
        </div>
      </header>
      {open === "dd" && me && (
        <div className="dd wb-pc-only" role="menu" aria-label={t("TX-GH-04")}><ul>{myMenu(me, logout).map((m) => <li key={m.copy}>{item(m, "mi")}</li>)}</ul></div>
      )}
      {open === "mfull" && (
        <div className="mfull wb-mo-only" role="menu" aria-label={t("TX-GH-05")}><ul>{mobileItems.map((m) => <li key={m.copy}>{item(m, "mi")}</li>)}</ul></div>
      )}
    </>
  );
}

/**
 * 운영자 헤더(하이파이 3차 D3-03 가): 로고와 "운영자" 표지는 왼쪽, 운영자 화면 메뉴 4개는 가운데.
 * 로그아웃(TX-GM-07)은 오른쪽에 둔다(모델 headers.admin, 2026-12-03 03 문서 2.11절 (1)). 모바일은 메뉴 버튼 안에 메뉴와 로그아웃을 모은다(운영자 화면은 PC만 그렸다, D3-01 가).
 */
const OP_NAV = [
  { copy: "TX-OP-02", href: ROUTES.opReview(), path: "/operator/review" },
  { copy: "TX-OP-03", href: ROUTES.opDispute(), path: "/operator/dispute" },
  { copy: "TX-OP-04", href: ROUTES.opReviewReport(), path: "/operator/review-report" },
  { copy: "TX-OP-05", href: ROUTES.opMessageReport(), path: "/operator/message-report" },
] as const;

function OperatorHeader({ onLogout }: { onLogout: () => void }) {
  const path = (usePathname() ?? "").replace(/\/$/, "");
  const [open, setOpen] = useState(false);
  const cur = (p: string) => path === p;
  return (
    <>
      <header className="gh" data-section="S1">
        <div className="gh-in">
          <Link className="logo" href={ROUTES.opReview()} data-copy="LD-L-01-1">{t("LD-L-01-1")}</Link>
          <span className="chip optag" data-copy="TX-OP-01">{t("TX-OP-01")}</span>
          <nav className="gn wb-pc-only" aria-label="운영자 메뉴">
            {OP_NAV.map((m) => <Link key={m.copy} className={`nl${cur(m.path) ? " is-cur" : ""}`} href={m.href} data-copy={m.copy} aria-current={cur(m.path) ? "page" : undefined}>{t(m.copy)}</Link>)}
          </nav>
          <div className="gr">
            <button type="button" className="nl wb-pc-only" onClick={onLogout} data-copy="TX-GM-07" data-testid="logout">{t("TX-GM-07")}</button>
            <button type="button" className="nl wb-mo-only" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)} data-copy="TX-GH-05"><Menu className="ic" aria-hidden="true" />{t("TX-GH-05")}</button>
          </div>
        </div>
      </header>
      {open && (
        <div className="mfull wb-mo-only" role="menu" aria-label={t("TX-GH-05")}>
          <ul>
            {OP_NAV.map((m) => <li key={m.copy}><Link className="mi" href={m.href} data-copy={m.copy} onClick={() => setOpen(false)}>{t(m.copy)}</Link></li>)}
            <li><button type="button" className="mi" onClick={onLogout} data-copy="TX-GM-07" data-testid="logout-mo">{t("TX-GM-07")}</button></li>
          </ul>
        </div>
      )}
    </>
  );
}

// ---------- 바닥글(landing.yaml L-11) ----------

export function Footer() {
  return (
    <footer className="ft" data-section="L-11">
      <div className="wrap">
        <nav className="ft-l" aria-label="바닥글">
          <Link className="fl" href={ROUTES.terms} data-copy="LD-L-11-1">{t("LD-L-11-1")}</Link>
          <Link className="fl" href={ROUTES.privacy} data-copy="LD-L-11-2">{t("LD-L-11-2")}</Link>
          <Link className="fl" href={ROUTES.support} data-copy="LD-L-11-3">{t("LD-L-11-3")}</Link>
        </nav>
        <p className="ft-i" data-copy="LD-L-11-4">{t("LD-L-11-4")}</p>
      </div>
    </footer>
  );
}

// ---------- 프로젝트 카드 ----------

/** O-15(사용자 확정 2026-11-30): 값이 없을 때의 표기 */
const NO_BUDGET = "예산 협의";
const NO_RATING = "신규 의뢰자";

/** HOME 모집 카드(landing.yaml L-06 card, 하이파이 .lcard). expanded: 카드가 1~2개일 때 업무 설명과 필요 기술(HP-05) */
export function LandingCard({ p, applicants, today, expanded }: { p: Project; applicants: number; today: string; expanded: boolean }) {
  const F = LANDING_CARD;
  const budget = budgetValue(p.budget);
  return (
    <Link className="lcard" href={ROUTES.project(p.id)} data-testid="lcard">
      <div className="lc-m">
        <div className="badges">
          <Badge status="모집 중" />
          {p.workType && <span className="chip">{p.workType}</span>}
          {p.category && <span className="chip">{p.category}</span>}
        </div>
        <h3 className="lc-t">{p.title}</h3>
        <p className="lc-c">
          {budget
            ? <span className="lc-term"><span className="lc-k">{splitLabel(F.terms[0])[0]}</span><span className="lc-v"><Nobreak text={`${budget}원`} /></span></span>
            : <span className="lc-term"><span className="lc-v">{NO_BUDGET}</span></span>}
          <span className="lc-term"><span className="lc-k">{splitLabel(F.terms[1])[0]}</span><span>{p.period}</span></span>
          {p.workMode && <span className="lc-term"><span>{p.workMode}</span></span>}
        </p>
        {expanded && (
          <div className="lc-x">
            <p className="lc-desc">{p.description}</p>
            {p.skills.length > 0 && <div className="chips">{p.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div>}
          </div>
        )}
      </div>
      <div className="lc-s">
        <p className="lc-d"><span>{splitLabel(F.side[0])[0]}</span> <span>{fill(splitLabel(F.side[0])[1], dday(p.recruitDeadline, today))}</span></p>
        <p className="lc-o"><span>{splitLabel(F.side[1])[0]}</span> <span>{fill(splitLabel(F.side[1])[1], applicants)}</span></p>
        <p className="lc-o"><span>{splitLabel(F.side[2])[0]}</span> <span>{NO_RATING}</span></p>
      </div>
    </Link>
  );
}

/** 프로젝트 찾기 카드(screens.yaml H-02 S5, 하이파이 .pcard). 프로젝트 상세 S6도 같은 부품을 쓴다. */
export function ProjectCard({ p, badge }: { p: Project; badge?: ReactNode }) {
  const budget = budgetValue(p.budget);
  return (
    <Link className="pcard" href={ROUTES.project(p.id)} data-testid="pcard">
      {badge ?? <Badge status="모집 중" />}
      <h3 className="pc-t">{p.title}</h3>
      <span className="ph meta">{p.category}</span>
      <dl className="pc-m">
        {budget ? <div><dt data-copy="TX-H02-17">{t("TX-H02-17")}</dt><dd>{budget}원</dd></div> : <div><dd>{NO_BUDGET}</dd></div>}
        <div><dt data-copy="TX-H02-18">{t("TX-H02-18")}</dt><dd>{p.recruitDeadline}</dd></div>
      </dl>
    </Link>
  );
}

// ---------- CP-14 미확정 표지 ----------

export function Pending({ id }: { id: string }) {
  return <span className="pend" data-pending={id}>{PENDING[id] ?? `[미확정 ${id}]`}</span>;
}

// ---------- 이번 판 전용 ----------

/** 테스트 데이터판 띠: 모든 화면 위쪽에 늘 보인다(기획 5절 7항). 서버판은 실제 저장과 토스 테스트 결제가 있어 글을 바꾼다 */
export function TestBanner() {
  return (
    <div className="wb-test-banner" role="note" data-testid="test-banner">
      {process.env.NEXT_PUBLIC_BACKEND === "supabase" ? SV.banner : "테스트 데이터판: 실제 결제와 실제 저장 없음"}
    </div>
  );
}

/**
 * 이번 판에서 만들지 않는 화면으로 가는 연결(이번 판 전용 글).
 * bundle을 주면 이번 판 안에서 뒤 묶음이 만들 화면이다(개발 중 임시 안내. 그 묶음에서 실제 화면으로 바꾼다).
 */
export function Preparing({ what, bundle }: { what: string; bundle?: number }) {
  const body = bundle
    ? `${what} 화면은 개발 묶음 ${bundle}에서 만듭니다.`
    : `${what} 화면은 다음 판에서 만듭니다. 테스트 데이터판은 핵심 흐름(등록, 지원, 선정, 계약, 모의 결제)까지 동작합니다.`;
  return (
    <main className="wrap pg" data-testid="preparing">
      <Empty title="이번 판에서 준비 중입니다." body={body} action={<Btn kind="s" copy="TX-CM-10" href="/" />} />
    </main>
  );
}

/** 준비 중 화면 전체(헤더 포함) */
export function PreparingPage({ what, bundle }: { what: string; bundle?: number }) {
  return <Screen><Header /><Preparing what={what} bundle={bundle} /></Screen>;
}

/** 기록이 없거나 볼 수 없을 때(개발 참고 6절): 문구와 HOME으로 가기. 존재 여부를 드러내지 않도록 같은 안내를 쓴다. */
export function Blocked({ copy = "TX-CM-04" }: { copy?: string }) {
  return (
    <main className="wrap pg" data-testid="blocked">
      <Empty title={<Tx id={copy} />} action={<Btn kind="s" copy="TX-CM-10" href="/" />} />
    </main>
  );
}
