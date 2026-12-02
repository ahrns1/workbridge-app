"use client";
// H-03 프로젝트 상세. 정본: screens.yaml H-03(S2~S6, role_rows 16행, button_copy, extra_copy), 하이파이 H-03-a~g.
// 버튼 구성: src/domain/visibility.ts(00 6절 표). 주 버튼은 행의 첫 버튼이고, 위험 버튼(btn-d)은 위험 종류를 유지한다.
// PC는 오른쪽 따라오는 카드, 모바일은 화면 아래 고정 띠에 앞 버튼 두 개와 본문 끝(S5-행동)에 나머지 버튼.
import { Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Band, Blocked, Btn, Header, ProjectCard, Screen, Tx, t, type BtnKind } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { budgetValue, fill, isPublic, maskName, sameCategoryOpen, ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { projectDetailActions, viewerOf, type DetailAction } from "@/domain/visibility";
import type { Contract, Db } from "@/domain/types";

/** 00 6절 버튼 이름 -> 하이파이 문구 ID와 종류(screens.yaml H-03 button_copy, S5) */
/** t는 button_copy의 종류(btn-p, btn-s, btn-d)다. */
const BUTTON: Record<DetailAction, { copy: string; t: "p" | "s" | "d" }> = {
  "프로젝트 취소": { copy: "TX-H03-20", t: "d" },
  "보완하기": { copy: "TX-H03-21", t: "p" },
  "수정": { copy: "TX-H03-22", t: "s" },
  "지원자 목록": { copy: "TX-H03-23", t: "p" },
  "모집 마감": { copy: "TX-H03-24", t: "s" },
  "계약서 보기": { copy: "TX-H03-25", t: "s" },
  "결제하기": { copy: "TX-H03-26", t: "p" },
  "계약 취소": { copy: "TX-H03-27", t: "d" },
  "프로젝트 진행 화면": { copy: "TX-H03-28", t: "p" },
  "지원서 이어 쓰기": { copy: "TX-H03-29", t: "p" },
  "내 지원서 보기": { copy: "TX-H03-30", t: "p" },
  "지원하기": { copy: "TX-H03-13", t: "p" },
  "관심 프로젝트로 저장": { copy: "TX-H03-14", t: "s" },
};

/**
 * 버튼 순서와 종류. 하이파이 그림(H-03-a: 지원자 목록이 주 버튼, H-03-b: 결제하기가 주 버튼)을 따른다.
 * 주 버튼 종류(btn-p)의 첫 버튼을 맨 앞에 두고 주 버튼으로 그린다. 주 버튼 종류가 없으면 첫 위험 아닌 버튼이 주 버튼이다
 * (서명 대기의 계약서 보기, screens.yaml H-03 role_rows note). 나머지 btn-p는 보조로 그린다(주 버튼은 하나).
 */
function arrange(actions: DetailAction[]): { a: DetailAction; kind: BtnKind }[] {
  const pi = actions.findIndex((a) => BUTTON[a].t === "p");
  const list = pi > 0 ? [actions[pi], ...actions.filter((_, i) => i !== pi)] : [...actions];
  return list.map((a, i) => ({ a, kind: BUTTON[a].t === "d" ? "d" : i === 0 ? "p" : "s" }));
}

/** 그 프로젝트의 지금 계약(취소되지 않은 것) */
const liveContract = (db: Db, projectId: string): Contract | null =>
  db.contracts.filter((c) => c.projectId === projectId && c.status !== "계약 취소").sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;

function Detail() {
  const id = useSearchParams().get("id") ?? "";
  const { db, me, ready } = useDb();
  const router = useRouter();
  const [band, setBand] = useState(false); // 다른 클라이언트가 지원하기를 누름(TX-H03-36)
  const [error, setError] = useState(false);
  if (!ready || !db) return <main className="wrap pg" />;

  const p = db.projects.find((x) => x.id === id);
  // 기록이 없거나, 공개 전 상태를 그 클라이언트가 아닌 사람이 열면 같은 안내(존재 여부를 드러내지 않는다)
  if (!p || (!isPublic(p) && me?.id !== p.clientId) || p.status === "임시 저장") return <Blocked />;

  const myApp = me?.role === "partner" ? db.applications.find((a) => a.projectId === p.id && a.partnerId === me.id) ?? null : null;
  const contract = liveContract(db, p.id) ?? db.contracts.filter((c) => c.projectId === p.id).sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
  const viewer = viewerOf(me, p, myApp);
  const { actions, notice } = projectDetailActions(viewer, p, contract);
  const saved = me ? db.favorites.some((f) => f.partnerId === me.id && f.projectId === p.id) : false;
  const client = db.accounts.find((a) => a.id === p.clientId);
  const applicants = E.validApplications(db, p.id).length;
  const budget = budgetValue(p.budget);

  const run = (cmd: (x: Db, now: number) => unknown) => {
    setError(false);
    try { R.mutate(cmd); } catch { setError(true); }
  };
  const onAction = (a: DetailAction) => {
    const login = () => router.push(ROUTES.loginRequired(p.id)); // 복귀 의도는 프로젝트 ID 하나(O-07, HD-06 A)
    switch (a) {
      case "지원하기":
        if (viewer.kind === "guest") return login();
        if (viewer.kind === "otherClient") return setBand(true);
        return router.push(ROUTES.apply(p.id));
      case "관심 프로젝트로 저장":
        if (viewer.kind === "guest") return login();
        if (!saved && me) run((x) => E.toggleFavorite(x, me.id, p.id));
        return;
      case "지원서 이어 쓰기": return router.push(ROUTES.apply(p.id));
      case "내 지원서 보기": return router.push(ROUTES.myApplications(myApp?.id));
      case "보완하기": case "수정": return router.push(ROUTES.newProject(p.id));
      case "지원자 목록": return router.push(ROUTES.applicants(p.id));
      case "계약서 보기": return contract && router.push(ROUTES.contract(contract.id));
      case "결제하기": return contract && router.push(ROUTES.pay(contract.id));
      case "프로젝트 진행 화면": return contract && router.push(ROUTES.progress(contract.id));
      case "모집 마감": return me && run((x, now) => E.closeRecruit(x, p.id, now, me.id));
      case "프로젝트 취소": return me && run((x, now) => E.cancelProject(x, me.id, p.id, now));
      case "계약 취소": return me && contract && run((x, now) => E.cancelContractBeforePayment(x, me.id, contract.id, now));
    }
  };
  const btn = ({ a, kind }: { a: DetailAction; kind: BtnKind }, wide = true) =>
    <Btn key={a} kind={kind} copy={BUTTON[a].copy} wide={wide} onClick={() => onAction(a)} testId={`act-${a}`} />;
  const arranged = arrange(actions);

  const payNote = viewer.kind === "owner" && p.status === "계약 중" && contract?.status === "결제 대기";
  const ended = viewer.kind === "partner" && notice === "모집이 끝났습니다";
  const statusNote = notice === "상태 안내";
  const others = ended ? sameCategoryOpen(db.projects, p) : [];
  const mobileBar = arranged.slice(0, 2);
  const mobileRest = arranged.slice(2);
  const safeNote = <p className="note" data-copy="TX-H03-15">{t("TX-H03-15")}</p>;
  const savedNote = saved && actions.includes("관심 프로젝트로 저장") && <p className="note" role="status" data-copy="TX-CM-02">{t("TX-CM-02")}</p>;

  return (
    <>
      <main className="wrap pg">
        <div className="stack">
          {band && <Band testId="band-other-client" text={<Tx id="TX-H03-36" />} onClose={() => setBand(false)} />}
          {error && <p className="ferr" role="alert"><Tx id="TX-CM-04" /></p>}
          <div className="g12">
            <div className="s8 stack">
              <section className="sec" data-section="S2">
                <div className="badges">
                  <Badge status={p.status} />
                  {myApp && myApp.status !== "임시 저장" && <Badge status={myApp.status} prefix="내 지원" />}
                </div>
                <h2 className="t-h1" data-testid="project-title">{p.title}</h2>
                <span className="ph meta">{p.category}</span>
                <dl className="meta-row">
                  <div><dt data-copy="TX-H03-02">{t("TX-H03-02")}</dt><dd>{ymd(p.createdAt)}</dd></div>
                  <div><dt data-copy="TX-H03-03">{t("TX-H03-03")}</dt><dd>{maskName(client?.name ?? "")}</dd></div>
                </dl>
              </section>
              <section className="sec" data-section="S3">
                <div className="card">
                  <dl className="kvs c2">
                    <div className="kv"><dt data-copy="TX-H03-04">{t("TX-H03-04")}</dt><dd>{budget ? `${budget}원` : "예산 협의"}</dd></div>
                    <div className="kv"><dt data-copy="TX-H03-05">{t("TX-H03-05")}</dt><dd>{p.period}</dd></div>
                    <div className="kv"><dt data-copy="TX-H03-06">{t("TX-H03-06")}</dt><dd>{p.workMode}</dd></div>
                    <div className="kv"><dt data-copy="TX-H03-07">{t("TX-H03-07")}</dt><dd>{p.workType}</dd></div>
                    <div className="kv"><dt data-copy="TX-H03-08">{t("TX-H03-08")}</dt><dd>{p.recruitDeadline}</dd></div>
                    <div className="kv"><dt data-copy="TX-H03-09">{t("TX-H03-09")}</dt><dd>{applicants}</dd></div>
                  </dl>
                </div>
              </section>
              <section className="sec" data-section="S4">
                <h3 className="t-h3" data-copy="TX-H03-10">{t("TX-H03-10")}</h3>
                <p>{p.description}</p>
                {p.skills.length > 0 && <><h3 className="t-h3" data-copy="TX-H03-11">{t("TX-H03-11")}</h3><div className="chips">{p.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div></>}
                {p.fileNames.length > 0 && <><h3 className="t-h3" data-copy="TX-H03-12">{t("TX-H03-12")}</h3><p>{p.fileNames.join(", ")}</p></>}
              </section>
              {ended && (
                <section className="sec cond" data-section="S6">
                  <div className="box b-info"><Info className="ic" aria-hidden="true" /><div className="box-b"><p className="strong" data-copy="TX-H03-16">{t("TX-H03-16")}</p></div></div>
                  {others.length > 0 && (
                    <>
                      <h3 className="t-h3" data-copy="TX-H03-17">{t("TX-H03-17")}</h3>
                      <div className="plist">{others.map((x) => <ProjectCard key={x.id} p={x} />)}</div>
                    </>
                  )}
                  <Btn kind="s" copy="TX-H03-38" href={ROUTES.projects(p.category)} />
                </section>
              )}
              {/* 모바일 본문 끝: 고정 띠에 들어가지 않는 버튼(하이파이 S5-행동) */}
              {(mobileRest.length > 0 || payNote || statusNote || actions.length > 0) && (
                <section className="sec wb-mo-only" data-section="S5-행동">
                  {payNote && <p className="note" data-copy="TX-H03-34">{t("TX-H03-34")}</p>}
                  {statusNote && <p className="note" data-copy="TX-H03-37">{fill(t("TX-H03-37"), p.status)}</p>}
                  {mobileRest.length > 0 && <div className="acts">{mobileRest.map((x) => btn(x))}</div>}
                  {savedNote}
                  {actions.length > 0 && safeNote}
                </section>
              )}
            </div>
            {!ended && (
              <aside className="s4 wb-pc-only">
                <section className="sec" data-section="S5">
                  <div className="card sticky">
                    <div className="acts">
                      {payNote && <p className="note" data-copy="TX-H03-34">{t("TX-H03-34")}</p>}
                      {statusNote && <p className="note" data-copy="TX-H03-37" data-testid="status-note">{fill(t("TX-H03-37"), p.status)}</p>}
                      {arranged.map((x) => btn(x))}
                      {savedNote}
                      {actions.length > 0 && safeNote}
                    </div>
                  </div>
                </section>
              </aside>
            )}
          </div>
        </div>
      </main>
      {mobileBar.length > 0 && (
        <div className="mbar wb-mo-only" data-section="S5">
          <div className="bar-b">{mobileBar.map((x) => btn(x, false))}</div>
        </div>
      )}
    </>
  );
}

export default function ProjectViewPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Detail /></Suspense>
    </Screen>
  );
}
