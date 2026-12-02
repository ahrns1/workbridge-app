"use client";
// H-18 내 지원 현황. 정본: screens2.yaml H-18(S2~S4, extra_copy, states), 03_지원.md 단계 표 6행과 예외 4행, 하이파이 H-18-a, b.
// 상태 필터는 그림의 5개다. 계약 성립, 계약 불성립, 지원 취소는 "전체"에 보이고 그 상태의 지원이 있을 때만 필터에도 00 7.2 순서 자리에 더한다(확인 항목 B3-9).
// 지원 취소는 확인 상자(CP-10)를 거친다(개발 참고 10절, 확인 항목 B3-12). 주소의 id는 열어 보일 지원서다(03 예외 2행).
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Choices, Confirm, Empty, Header, Pending, Screen, Tx, t, won } from "@/components/ui";
import { B3 } from "@/copy/b3";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { APPLICATION_FILTERS, OTHER_APPLICATION_STATUSES, myApplications, ymd, type ApplicationRow } from "@/domain/display";
import * as E from "@/domain/engine";
import type { Db } from "@/domain/types";

// 필터 칩 순서는 00 7.2 지원 상태 표 순서다(하이파이 H-18-a: 계약 성립은 선정 다음, 2026-12-02 대조)
const STATUS_ORDER: string[] = ["임시 저장", "제출됨", "선정", "계약 성립", "계약 불성립", "미선정", "지원 취소", "지원 종료"];
const BADGE_COPY: Record<string, string> = { "제출됨": "TX-H18-04", "임시 저장": "TX-H18-09", "선정": "TX-H18-11", "미선정": "TX-H18-13", "지원 종료": "TX-H18-16" };

function Mine() {
  const focusId = useSearchParams().get("id");
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [filter, setFilter] = useState("");
  const [ask, setAsk] = useState<string | null>(null);
  const [failed, setFailed] = useState<null | ((x: Db, now: number) => unknown)>(null);
  const askRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ready && !me) router.replace(ROUTES.loginRequired());
  }, [ready, me, router]);
  useEffect(() => {
    if (ask) { askRef.current?.scrollIntoView?.({ block: "center" }); askRef.current?.focus(); }
  }, [ask]);
  useEffect(() => {
    focusRef.current?.scrollIntoView?.({ block: "center" });
  }, [ready, focusId]);

  if (!ready || !db || !me) return <main className="wrap pg" />;
  if (me.role !== "partner") return <Blocked copy="TX-CM-05" />;

  const all = myApplications(db, me.id, "");
  const rows = myApplications(db, me.id, filter);
  const extra = OTHER_APPLICATION_STATUSES.filter((s) => all.some((r) => r.application.status === s));
  const options: [string, ReactNode][] = [["", <Tx key="all" id="TX-H18-03" />], ...[...APPLICATION_FILTERS, ...extra].sort((x, y) => STATUS_ORDER.indexOf(x) - STATUS_ORDER.indexOf(y)).map((s): [string, ReactNode] => [s, s])];

  const run = (cmd: (x: Db, now: number) => unknown) => {
    setFailed(null);
    try { R.mutate(cmd); } catch { setFailed(() => cmd); }
  };
  const contractOf = (applicationId: string) => {
    const list = db.contracts.filter((c) => c.applicationId === applicationId).sort((a, b) => b.createdAt - a.createdAt);
    return (list.find((c) => c.status !== "계약 취소") ?? list[0])?.id ?? null;
  };
  const open = ask && all.some((r) => r.application.id === ask && r.application.status === "제출됨") ? ask : null;

  const row = ({ application: a, project: p }: ApplicationRow) => {
    const copy = BADGE_COPY[a.status];
    const cid = contractOf(a.id);
    const focused = a.id === focusId;
    return (
      <div key={a.id} ref={focused ? focusRef : undefined} className="card app-row" data-testid="app-row" data-status={a.status} aria-current={focused || undefined}>
        <div className="ac-h">
          <Badge status={a.status} prefix="내 지원" copy={copy} />
        </div>
        <h3 className="t-h3">{p?.title ?? ""}</h3>
        {a.status === "미선정" ? (
          <p data-copy="TX-H18-14">{t("TX-H18-14")}</p>
        ) : (
          <dl className="kvs c2">
            <div className="kv"><dt data-copy="TX-H18-05">{t("TX-H18-05")}</dt><dd>{a.proposedAmount != null ? won(a.proposedAmount) : B3.noDate}</dd></div>
            {a.submittedAt != null && <div className="kv"><dt data-copy="TX-H18-06">{t("TX-H18-06")}</dt><dd>{ymd(a.submittedAt)}</dd></div>}
          </dl>
        )}
        <div className="frow">
          {a.status === "임시 저장" && <Btn kind="s" copy="TX-H18-10" href={ROUTES.apply(a.projectId)} testId="resume-app" />}
          {a.status === "제출됨" && (
            <>
              <Btn kind="g" copy="TX-H18-07" href={ROUTES.project(a.projectId)} testId="view-app" />
              <Btn kind="d" copy="TX-H18-08" onClick={() => { setFailed(null); setAsk(a.id); }} testId="withdraw" />
            </>
          )}
          {(a.status === "선정" || a.status === "계약 성립") && cid && <Btn kind="s" copy="TX-H18-12" href={ROUTES.contract(cid)} testId="view-contract" />}
          {a.status === "미선정" && <Btn kind="s" copy="TX-H18-15" href={ROUTES.projects(p?.category)} testId="same-category" />}
        </div>
      </div>
    );
  };

  return (
    <main className="wrap pg">
      <div className="stack">
        <section className="sec" data-section="S2">
          <h2 className="t-h1" data-copy="TX-H18-01">{t("TX-H18-01")}</h2>
        </section>
        <section className="sec wb-mo-only" data-section="S3">
          <div className="frow">
            <span className="lab" data-copy="TX-H18-02">{t("TX-H18-02")}</span>
            <div className="chips wrapped" role="group" aria-label={t("TX-H18-02")}>
              {options.map(([v, label]) => (
                <button key={v} type="button" className={`chip${filter === v ? " is-on" : ""}`} aria-pressed={filter === v} onClick={() => setFilter(v)} data-testid={`chip-${v || "all"}`}>{label}</button>
              ))}
            </div>
          </div>
        </section>
        <div className="g12">
          <aside className="s3 wb-pc-only">
            <section className="sec filt" data-section="S3">
              <fieldset className="fld">
                <legend className="t-h3" data-copy="TX-H18-02">{t("TX-H18-02")}</legend>
                <Choices name="application-filter" value={filter} onChange={setFilter} column options={options.map(([value, label]) => ({ value, label }))} />
              </fieldset>
            </section>
          </aside>
          <div className="s9 stack">
            {open && (
              <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
                <Confirm label="지원 취소" title={B3.withdrawAsk}>
                  <Btn kind="d" wide onClick={() => { setAsk(null); run((x, now) => E.withdrawApplication(x, me.id, open, now)); }} testId="confirm-ok">{B3.withdrawOk}</Btn>
                  <Btn kind="s" copy="TX-H09-17" wide onClick={() => setAsk(null)} testId="confirm-back" />
                </Confirm>
              </div>
            )}
            {failed && (
              <div className="box b-risk" role="alert" data-testid="list-error">
                <div className="box-b"><p><Tx id="TX-CM-04" /></p><Btn kind="s" copy="TX-CM-01" onClick={() => run(failed)} /></div>
              </div>
            )}
            <section className="sec" data-section="S4">
              {all.length === 0 ? <Empty title={<Tx id="TX-H18-17" />} action={<Btn kind="s" copy="TX-H18-18" href={ROUTES.projects()} testId="to-find" />} />
                : rows.length === 0 ? <Empty title={B3.noMatch} />
                : <><div className="plist">{rows.map(row)}</div><div className="badges"><Pending id="지원 횟수" /></div></>}
              {/* [미확정 지원 횟수]는 하이파이 H-18-a처럼 목록 아래에 둔다(모델 S4 항목, 2026-12-02 대조 2.11) */}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function MyApplicationsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Mine /></Suspense>
    </Screen>
  );
}
