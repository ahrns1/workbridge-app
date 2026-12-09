"use client";
// H-03 프로젝트 상세. 정본: screens.yaml H-03(S2~S6, role_rows 16행, button_copy, extra_copy), 하이파이 H-03-a~g.
// 버튼 구성: src/domain/visibility.ts(00 6절 표). 주 버튼은 행의 첫 버튼이고, 위험 버튼(btn-d)은 위험 종류를 유지한다.
// PC는 오른쪽 따라오는 카드, 모바일은 화면 아래 고정 띠에 앞 버튼 두 개와 본문 끝(S5-행동)에 나머지 버튼.
import { Info, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Band, Blocked, Btn, Confirm, Header, Nobreak, ProjectCard, Screen, Tx, t, type BtnKind } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { budgetValue, fill, isPublic, maskName, sameCategoryOpen, ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { arrangeActions, projectDetailActions, viewerOf, type DetailAction } from "@/domain/visibility";
import type { Contract, Db } from "@/domain/types";
import type { ArgsOf, CommandName } from "@/domain/commands";

/** 00 6절 버튼 이름 -> 하이파이 문구 ID와 종류(screens.yaml H-03 button_copy, S5) */
/** 00 6절 버튼 이름 -> 하이파이 문구 ID(screens.yaml H-03 button_copy). 순서와 종류는 visibility.ts arrangeActions */
const COPY_OF: Record<DetailAction, string> = {
  "프로젝트 취소": "TX-H03-20", "보완하기": "TX-H03-21", "수정": "TX-H03-22", "지원자 목록": "TX-H03-23", "모집 마감": "TX-H03-24",
  "계약서 보기": "TX-H03-25", "결제하기": "TX-H03-26", "계약 취소": "TX-H03-27", "프로젝트 진행 화면": "TX-H03-28",
  "지원서 이어 쓰기": "TX-H03-29", "내 지원서 보기": "TX-H03-30", "지원하기": "TX-H03-13", "관심 프로젝트로 저장": "TX-H03-14",
};

/**
 * 확인 상자(CP-10)를 거치는 버튼(사용자 확인 B1-4 가, 2026-12-02 "권장안대로 해").
 * 계약 취소는 결제 전 취소라서 H-09 문구(TX-H09-15~17)를 쓴다.
 * 모집 마감과 프로젝트 취소는 모델에 확인 문구가 없어 이번 판 전용 글을 쓴다(질문은 TX-H08-39 형식, 버튼은 "... 확정").
 */
type Ask = "모집 마감" | "프로젝트 취소" | "계약 취소";
const ASK: Record<Ask, { q: string; qCopy?: string; ok: string; okCopy?: string; danger: boolean }> = {
  "모집 마감": { q: "모집을 마감합니까? 마감하면 새 지원을 받지 않고 다시 열 수 없습니다. 지원자가 없으면 프로젝트는 무지원 종료됩니다.", ok: "모집 마감 확정", danger: false },
  "프로젝트 취소": { q: "프로젝트를 취소합니까? 취소하면 되돌릴 수 없습니다. 지원자가 있으면 취소를 알리고, 결제 전 계약이 있으면 함께 취소합니다.", ok: "프로젝트 취소 확정", danger: true },
  "계약 취소": { q: "", qCopy: "TX-H09-15", ok: "", okCopy: "TX-H09-16", danger: true },
};
const isAsk = (a: DetailAction): a is Ask => a in ASK;

/** 그 프로젝트의 지금 계약(취소되지 않은 것) */
const liveContract = (db: Db, projectId: string): Contract | null =>
  db.contracts.filter((c) => c.projectId === projectId && c.status !== "계약 취소").sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;

function Detail() {
  const id = useSearchParams().get("id") ?? "";
  const { db, me, ready } = useDb();
  const router = useRouter();
  const [band, setBand] = useState(false); // 다른 클라이언트가 지원하기를 누름(TX-H03-36)
  // 서버 오류 상태(screens.yaml H-03): TX-CM-04와 TX-CM-01 버튼. 이번 판은 저장 실패나 상태 충돌이 이 자리에 온다.
  const [failed, setFailed] = useState<null | (() => void)>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const askRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ask) return;
    askRef.current?.scrollIntoView?.({ block: "center" });
    askRef.current?.focus();
  }, [ask]);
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

  const run = <N extends CommandName,>(name: N, args: ArgsOf<N>) => {
    setFailed(null);
    R.exec(name, args).catch(() => setFailed(() => () => run(name, args)));
  };
  const confirmed = (a: Ask) => {
    setAsk(null);
    if (!me) return;
    if (a === "모집 마감") run("closeRecruit", { projectId: p.id });
    else if (a === "프로젝트 취소") run("cancelProject", { projectId: p.id });
    else if (contract) run("cancelContractBeforePayment", { contractId: contract.id });
    else setFailed(() => () => undefined); // 취소할 계약이 없으면 오류 상자를 그대로 둔다
  };
  const onAction = (a: DetailAction) => {
    if (isAsk(a)) { setFailed(null); return setAsk(a); }
    const login = () => router.push(ROUTES.loginRequired(p.id)); // 복귀 의도는 프로젝트 ID 하나(O-07, HD-06 A)
    switch (a) {
      case "지원하기":
        if (viewer.kind === "guest") return login();
        if (viewer.kind === "otherClient") return setBand(true);
        return router.push(ROUTES.apply(p.id));
      case "관심 프로젝트로 저장":
        if (viewer.kind === "guest") return login();
        if (!saved && me) run("toggleFavorite", { projectId: p.id });
        return;
      case "지원서 이어 쓰기": return router.push(ROUTES.apply(p.id));
      case "내 지원서 보기": return router.push(ROUTES.myApplications(myApp?.id));
      case "보완하기": case "수정": return router.push(ROUTES.newProject(p.id));
      case "지원자 목록": return router.push(ROUTES.applicants(p.id));
      case "계약서 보기": return contract && router.push(ROUTES.contract(contract.id));
      case "결제하기": return contract && router.push(ROUTES.pay(contract.id));
      case "프로젝트 진행 화면": return contract && router.push(ROUTES.progress(contract.id));
    }
  };
  const btn = ({ action: a, kind }: { action: DetailAction; kind: BtnKind }, wide = true) =>
    <Btn key={a} kind={kind} copy={COPY_OF[a]} wide={wide} onClick={() => onAction(a)} testId={`act-${a}`} />;
  const arranged = arrangeActions(actions);
  // 상자가 열린 채 계정이나 상태가 바뀌어 그 버튼이 사라지면 상자를 보이지 않는다
  const open = ask && actions.includes(ask) ? ask : null;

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
          {failed && (
            <div className="box b-risk" role="alert" data-testid="detail-error">
              <TriangleAlert className="ic" aria-hidden="true" />
              <div className="box-b"><p><Tx id="TX-CM-04" /></p><Btn kind="s" copy="TX-CM-01" onClick={() => failed()} /></div>
            </div>
          )}
          <div className="g12">
            <div className="s8 stack">
              {/* 확인 상자: 하이파이 H-14 계정 연결 질문 형식(본문 단 안, 두 버튼 wide, 거절은 보조 버튼) */}
              {open && (
                <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
                  <Confirm
                    label={open}
                    title={ASK[open].qCopy ? <Tx id={ASK[open].qCopy!} /> : ASK[open].q}
                  >
                    <Btn kind={ASK[open].danger ? "d" : "p"} copy={ASK[open].okCopy} wide onClick={() => confirmed(open)} testId="confirm-ok">{ASK[open].okCopy ? undefined : ASK[open].ok}</Btn>
                    <Btn kind="s" copy="TX-H09-17" wide onClick={() => setAsk(null)} testId="confirm-back" />
                  </Confirm>
                </div>
              )}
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
                    <div className="kv"><dt data-copy="TX-H03-04">{t("TX-H03-04")}</dt><dd>{budget ? <Nobreak text={`${budget}원`} /> : "예산 협의"}</dd></div>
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
