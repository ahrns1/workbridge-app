"use client";
// H-05 지원서 작성. 정본: screens.yaml H-05(S2~S4, extra_copy, states), 03_지원.md 단계 표 4~5행과 예외 표. 하이파이 H-05-a~c.
// 주소 값: id(프로젝트), check(입력 검사를 먼저 보임, H-05-b), busy(제출 처리 중 표시, H-05-c).
// 작성 내용은 자동으로 임시 저장한다(R-01). 제출하면 같은 화면에서 TX-H05-17과 내 지원 현황 보기 버튼을 보인다(H-05-c 흐름).
// 이미 지원한 프로젝트를 주소로 열면 프로젝트 상세로 보낸다(03 예외 2행). 모집이 끝났으면 TX-H05-16과 같은 분야 모집 중 프로젝트를 보인다(03 예외 3행).
import { ChevronDown, Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ROUTES } from "@/app/routes";
import { ErrorSummary, FieldError, MoneyInput } from "@/components/form";
import { Badge, Blocked, Btn, Header, Nobreak, Pending, ProjectCard, Screen, Tx, t } from "@/components/ui";
import { B3 } from "@/copy/b3";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { budgetValue, fill, isPublic, parseMoney, sameCategoryOpen } from "@/domain/display";
import * as E from "@/domain/engine";
import { TEST_VALUES } from "@/domain/testValues";
import type { Account, Application, Project } from "@/domain/types";

interface FormState { amount: string; period: string; message: string; portfolio: string[] }

// 새 지원서는 포트폴리오를 고르지 않은 상태로 연다. 지원자가 고르지 않은 자료를 상대에게 보내지 않는다(2026-12-02 사용자 결정, 하이파이 H-05 그림을 고친다).
const formOf = (a: Application | null): FormState => ({
  amount: a?.proposedAmount != null ? String(a.proposedAmount) : "", period: a?.period ?? "", message: a?.message ?? "", portfolio: a?.portfolioNames ?? [],
});
const inputOf = (f: FormState) => ({ proposedAmount: parseMoney(f.amount), period: f.period.trim(), message: f.message, portfolioNames: f.portfolio });
const touched = (f: FormState) => Boolean(f.amount || f.period.trim() || f.message.trim() || f.portfolio.length);

/** 프로젝트 요약(S2): PC는 오른쪽 따라오는 카드, 모바일은 제목 위 접힌 요약 */
function Summary({ p }: { p: Project }) {
  const budget = budgetValue(p.budget);
  return (
    <>
      <Badge status="모집 중" copy="TX-H05-01" />
      <h3 className="t-h3" data-testid="summary-title">{p.title}</h3>
      <dl className="kvs c1">
        <div className="kv"><dt data-copy="TX-H05-02">{t("TX-H05-02")}</dt><dd>{budget ? <Nobreak text={`${budget}원`} /> : "예산 협의"}</dd></div>
        <div className="kv"><dt data-copy="TX-H05-03">{t("TX-H05-03")}</dt><dd>{p.recruitDeadline}</dd></div>
      </dl>
      <Btn kind="g" copy="TX-H05-04" href={ROUTES.project(p.id)} />
    </>
  );
}

function Form({ me, project, draft, onDone, onSending }: { me: Account; project: Project; draft: Application | null; onDone: () => void; onSending: (on: boolean) => void }) {
  const params = useSearchParams();
  const busyParam = params.get("busy") === "1";
  const [form, setForm] = useState<FormState>(() => formOf(draft));
  const [tried, setTried] = useState(params.get("check") === "1");
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(form);
  const attempt = useRef<string | null>(null); // 같은 제출 두 번 방지(R-05): 제출을 처음 누를 때 만든다
  const portfolios = me.profile.portfolioNames;
  const max = TEST_VALUES.messageMaxChars;

  // 저장은 한 줄로 이어 실행하고, 제출은 기다리던 저장 뒤에 보낸다
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const persist = (f: FormState) => {
    if (!touched(f)) return;
    saving.current = saving.current.then(() =>
      R.exec("saveApplicationDraft", { projectId: project.id, input: inputOf(f) }).then(() => setFailed(false), () => setFailed(true)));
  };
  const persistRef = useRef(persist);
  useEffect(() => { persistRef.current = persist; });
  const update = (patch: Partial<FormState>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setForm(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; persistRef.current(latest.current); }, 400);
  };
  useEffect(() => () => {
    if (timer.current) { clearTimeout(timer.current); persistRef.current(latest.current); }
  }, []);
  useEffect(() => {
    if (tick > 0) document.querySelector<HTMLElement>('main [aria-invalid="true"]')?.focus();
  }, [tick]);

  const bad = E.validateApplication(inputOf(form));
  const errs = tried ? bad : [];
  const submit = () => {
    if (busy || busyParam) return;
    if (bad.length) { setTried(true); setTick(tick + 1); return; }
    setBusy(true);
    setFailed(false);
    attempt.current ??= `apply-${project.id}-${me.id}-${R.now()}`;
    const key = attempt.current;
    setTimeout(() => {
      if (timer.current) { clearTimeout(timer.current); timer.current = null; }
      onSending(true); // 제출이 저장되면 지원서가 "제출됨"이 된다. 완료 화면 전에 "이미 지원함" 이동이 먼저 일어나지 않게 알린다
      saving.current
        .then(() => R.exec("submitApplication", { projectId: project.id, input: inputOf(latest.current), requestKey: key }))
        .then(() => onDone(), () => { onSending(false); setBusy(false); setFailed(true); });
    }, 300);
  };
  const saved = <p className="saved" data-copy="TX-CM-02">{t("TX-CM-02")}</p>;
  const button = (wide: boolean) => <Btn kind="p" copy="TX-H05-13" busy={busy || busyParam} wide={wide} onClick={submit} testId="submit" />;

  return (
    <>
      <main className="wrap pg">
        <div className="stack">
          <div className="g12">
            <div className="s8 stack">
              <section className="sec wb-mo-only" data-section="S2">
                <details className="sum">
                  <summary><span className="ph">{project.title}</span><ChevronDown className="ic" aria-hidden="true" /></summary>
                  <div className="sum-b"><Summary p={project} /></div>
                </details>
              </section>
              <section className="sec" data-section="S3">
                {errs.length > 0 && <ErrorSummary count={errs.length} />}
                {failed && <div className="box b-risk" role="alert" data-testid="save-error"><div className="box-b"><p><Tx id="TX-CM-04" /></p></div></div>}
                <h2 className="t-h1" data-copy="TX-H05-05">{t("TX-H05-05")}</h2>
                <div className="card">
                  <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
                    <div className="fld">
                      <label className="lab" htmlFor="a-amount" data-copy="TX-H05-06">{t("TX-H05-06")}</label>
                      <MoneyInput id="a-amount" value={form.amount} onChange={(v) => update({ amount: v })} />
                      <div className="badges"><Pending id="제안 금액 필수" /></div>
                      <p className="help" data-copy="TX-H05-07">{t("TX-H05-07")}</p>
                    </div>
                    <div className="fld">
                      <label className="lab" htmlFor="a-period" data-copy="TX-H05-08">{t("TX-H05-08")}</label>
                      <input id="a-period" className={`in${errs.includes("period") ? " is-err" : ""}`} type="text" value={form.period} onChange={(e) => update({ period: e.target.value })}
                        aria-invalid={errs.includes("period") || undefined} aria-describedby={errs.includes("period") ? "a-period-e" : undefined} />
                      {errs.includes("period") && <FieldError id="a-period" copy="TX-H05-14" />}
                    </div>
                    <div className="fld">
                      <label className="lab" htmlFor="a-message" data-copy="TX-H05-09">{t("TX-H05-09")}</label>
                      <textarea id="a-message" className={`in ta${errs.includes("message") ? " is-err" : ""}`} rows={5} maxLength={max} value={form.message} onChange={(e) => update({ message: e.target.value })}
                        aria-invalid={errs.includes("message") || undefined} aria-describedby={errs.includes("message") ? "a-message-e" : undefined} />
                      {errs.includes("message") && <FieldError id="a-message" copy="TX-H05-15" />}
                      <p className="help r" data-copy="TX-H05-10" data-testid="counter">{fill(t("TX-H05-10"), form.message.length, max)}</p>
                    </div>
                    <fieldset className="fld">
                      <legend className="lab" data-copy="TX-H05-11">{t("TX-H05-11")}</legend>
                      {portfolios.length === 0 ? <p className="help" data-testid="no-portfolio">{B3.noPortfolio}</p> : (
                        <div className="choices col">
                          {portfolios.map((name) => {
                            const on = form.portfolio.includes(name);
                            return (
                              <label key={name} className={`choice${on ? " is-on" : ""}`}>
                                <input className="sr" type="checkbox" checked={on} data-testid="portfolio"
                                  onChange={() => update({ portfolio: on ? form.portfolio.filter((x) => x !== name) : [...form.portfolio, name] })} />
                                <span className="mark" />
                                <span>{name}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </fieldset>
                  </form>
                </div>
              </section>
              <section className="sec" data-section="S4">
                <div className="card wb-pc-only">
                  <p className="note" data-copy="TX-H05-12">{t("TX-H05-12")}</p>
                  <div className="actrow end">{saved}{button(false)}</div>
                </div>
                <p className="note wb-mo-only" data-copy="TX-H05-12">{t("TX-H05-12")}</p>
              </section>
            </div>
            <aside className="s4 wb-pc-only">
              <section className="sec" data-section="S2">
                <div className="card sticky"><Summary p={project} /></div>
              </section>
            </aside>
          </div>
        </div>
      </main>
      <div className="mbar wb-mo-only" data-section="S4">
        <div className="bar-b split">{saved}{button(false)}</div>
      </div>
    </>
  );
}

function Apply() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const mine = db && me ? db.applications.find((a) => a.projectId === id && a.partnerId === me.id) ?? null : null;
  const submittedBefore = !!mine && mine.status !== "임시 저장";

  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace(ROUTES.loginRequired(id));
    else if (submittedBefore && !done && !sending) router.replace(ROUTES.project(id)); // 이미 지원한 프로젝트(03 예외 2행)
  }, [ready, me, id, submittedBefore, done, sending, router]);

  if (!ready || !db || !me) return <main className="wrap pg" />;
  if (me.role !== "partner") return <Blocked copy="TX-CM-05" />; // H-03 권한 없음과 같다
  const project = db.projects.find((p) => p.id === id);
  if (!project || !isPublic(project)) return <Blocked />;

  if (done) {
    return (
      <main className="wrap pg" data-testid="apply-done">
        <div className="stack"><div className="g12"><div className="s8 stack">
          <section className="sec">
            <div className="box b-info" role="status"><Info className="ic" aria-hidden="true" /><div className="box-b"><p className="strong" data-copy="TX-H05-17">{t("TX-H05-17")}</p></div></div>
            <Btn kind="p" copy="TX-H05-18" href={ROUTES.myApplications()} testId="to-applications" />
          </section>
        </div></div></div>
      </main>
    );
  }
  if (submittedBefore && !sending) return <main className="wrap pg" />;

  if (project.status !== "모집 중") {
    const others = sameCategoryOpen(db.projects, project);
    return (
      <main className="wrap pg" data-testid="apply-ended">
        <div className="stack"><div className="g12"><div className="s8 stack">
          <section className="sec">
            <div className="box b-risk" role="alert"><div className="box-b"><p className="strong" data-copy="TX-H05-16">{t("TX-H05-16")}</p></div></div>
            {others.length > 0 && <div className="plist">{others.map((x) => <ProjectCard key={x.id} p={x} />)}</div>}
            <Btn kind="s" copy="TX-H03-38" href={ROUTES.projects(project.category)} />
          </section>
        </div></div></div>
      </main>
    );
  }

  return <Form key={project.id} me={me} project={project} draft={mine} onDone={() => setDone(true)} onSending={setSending} />;
}

export default function ApplyPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Apply /></Suspense>
    </Screen>
  );
}
