"use client";
// H-04 프로젝트 등록 3단계(기본 정보, 상세 내용, 조건)와 미리보기, 제출.
// 정본: screens.yaml H-04(S2~S5, step_copy, states), 02_프로젝트_등록.md 단계 표와 예외 표. 하이파이 H-04-a~e.
// 주소 값: id(임시 저장, 보완 요청, 모집 중 수정), step(1~3), preview(미리보기), check(입력 검사를 먼저 보임), busy(제출 처리 중 표시).
// 입력은 단계마다 임시 저장한다(R-01). 모집 중 프로젝트 수정(02 예외)은 같은 화면을 쓰고 저장하지 않고 제출 때 한 번에 반영한다(확인 항목 B3-13).
import { Check, ChevronDown, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ROUTES, ctaHref } from "@/app/routes";
import { ErrorSummary, FieldError, MoneyInput, ProjectPreview } from "@/components/form";
import { Blocked, Btn, Choices, Confirm, Header, Pending, Screen, Tx, t } from "@/components/ui";
import { B3 } from "@/copy/b3";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { CATEGORIES, EMPTY_FORM, WORK_MODES, budgetOf, formOf, formTouched, inputOf, parseSkills, type ProjectForm } from "@/domain/display";
import * as E from "@/domain/engine";
import type { Account, Project } from "@/domain/types";

type Field = "title" | "category" | "workType" | "description" | "budget" | "period" | "workMode" | "recruitDeadline";

/** 단계의 입력 오류. 엔진의 단계 검사에 예산 범위 검사를 더한다. */
function errorsOf(form: ProjectForm, step: 1 | 2 | 3, today: string): Field[] {
  const bad = E.validateProjectStep(inputOf(form), step, today) as Field[];
  if (step === 3 && budgetOf(form) === null) bad.push("budget");
  return bad;
}

const STEP_NAMES = ["TX-H04-02", "TX-H04-03", "TX-H04-04"] as const;
const STEP_M = ["TX-H04-05", "TX-H04-40", "TX-H04-41"] as const;

function Editor({ me, project }: { me: Account; project: Project | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const step = Math.min(3, Math.max(1, Number(params.get("step")) || 1)) as 1 | 2 | 3;
  const preview = params.get("preview") === "1";
  const busyParam = params.get("busy") === "1";
  const edit = project?.status === "모집 중";
  const relaxed = project?.status === "보완 요청" || edit; // 이미 모두 채운 프로젝트는 어느 단계로든 바로 간다
  const today = R.today();

  const [form, setForm] = useState<ProjectForm>(() => (project ? formOf(project) : EMPTY_FORM));
  const [draftId, setDraftId] = useState<string | undefined>(project?.id);
  const [tried, setTried] = useState<number[]>(params.get("check") === "1" ? [step] : []);
  const [tick, setTick] = useState(0); // 첫 오류 칸으로 포커스(G-13)
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [example, setExample] = useState(false);
  const [fileError, setFileError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(form);
  const idRef = useRef(draftId);
  const fileRef = useRef<HTMLInputElement>(null);

  // 임시 저장(R-01). 입력이 하나도 없으면 기록을 만들지 않는다. 모집 중 수정은 저장하지 않는다.
  // 저장은 한 줄로 이어 실행한다. 첫 저장이 끝나기 전에 다음 저장이 가면 초안이 두 개 생기기 때문이다(서버판은 응답이 늦다)
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const persist = (f: ProjectForm): Promise<string | undefined> => {
    if (edit || !formTouched(f)) return saving.current.then(() => idRef.current);
    const job = saving.current.then(async () => {
      try {
        const id = await R.exec("saveProjectDraft", { input: inputOf(f), projectId: idRef.current });
        if (!idRef.current) {
          idRef.current = id;
          setDraftId(id);
          router.replace(ROUTES.newProject(id, { step, preview }));
        }
        setFailed(false);
        return id;
      } catch {
        setFailed(true);
        return idRef.current;
      }
    });
    saving.current = job;
    return job;
  };
  const persistRef = useRef(persist);
  useEffect(() => { persistRef.current = persist; });
  const update = (patch: Partial<ProjectForm>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setForm(next);
    if (edit) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; persistRef.current(latest.current); }, 400);
  };
  // 화면을 떠날 때 아직 저장하지 않은 입력을 저장한다
  useEffect(() => () => {
    if (timer.current) { clearTimeout(timer.current); persistRef.current(latest.current); }
  }, []);
  useEffect(() => {
    if (tick > 0) document.querySelector<HTMLElement>('main [aria-invalid="true"]')?.focus();
  }, [tick]);

  // 미리보기를 주소로 직접 열었는데 빠진 칸이 있으면 그 단계로 보낸다
  const badStep = ([1, 2, 3] as const).find((s) => errorsOf(form, s, today).length > 0);
  useEffect(() => {
    if (preview && badStep) router.replace(ROUTES.newProject(draftId, { step: badStep, check: true }));
  }, [preview, badStep, draftId, router]);

  const errs = tried.includes(step) ? errorsOf(form, step, today) : [];
  const has = (f: Field) => errs.includes(f);
  const go = (to: { step: number; preview?: boolean }) => {
    void persist(latest.current).then((id) => router.push(ROUTES.newProject(id, { step: to.step, preview: to.preview })));
  };

  const next = () => {
    const bad = errorsOf(form, step, today);
    if (bad.length) { setTried([...tried.filter((s) => s !== step), step]); setTick(tick + 1); return; }
    if (step === 3) go({ step: 3, preview: true });
    else go({ step: step + 1 });
  };
  const back = () => (preview ? go({ step: 3 }) : go({ step: step - 1 }));

  const submit = () => {
    if (busy || busyParam) return;
    setBusy(true);
    setFailed(false);
    // 처리 중 표시를 잠시 보인다(03 로딩 상태). 같은 기록을 두 번 제출하지 못하도록 busy 동안 버튼은 막혀 있다.
    setTimeout(() => {
      if (timer.current) { clearTimeout(timer.current); timer.current = null; }
      const input = inputOf(latest.current);
      // 기다리던 임시 저장이 끝난 뒤 제출한다(초안 ID가 정해진 뒤)
      saving.current
        .then(() => edit
          ? R.exec("editOpenProject", { projectId: project!.id, input }).then(() => router.push(ROUTES.project(project!.id)))
          : R.exec("saveAndSubmitProject", { input, projectId: idRef.current }).then(() => router.push(ROUTES.myProjectsSubmitted)))
        .catch(() => { setBusy(false); setFailed(true); });
    }, 300);
  };

  const addFile = (file: File | undefined) => {
    if (!file) return;
    if (E.validateUpload(file.name, file.size)) { setFileError(true); return; }
    setFileError(false);
    const names = latest.current.fileNames;
    if (!names.includes(file.name)) update({ fileNames: [...names, file.name] });
  };

  const cats: string[] = [...CATEGORIES, ...(form.category && !(CATEGORIES as readonly string[]).includes(form.category) ? [form.category] : [])];
  const directDeal = preview && E.looksLikeDirectDeal(`${form.title} ${form.description}`);
  const names = STEP_NAMES.map((n) => t(n).replace(/^\d\s*/, ""));
  const showStep = preview ? 3 : step;
  const isDone = (n: number) => (preview ? true : n < step || (relaxed && n !== step));

  const actions = (wide: boolean) => {
    const prev = step > 1 || preview;
    const primary = preview
      ? <Btn kind="p" copy="TX-H04-15" busy={busy || busyParam} wide={wide} onClick={submit} testId="submit" />
      : <Btn kind="p" copy={step === 3 ? "TX-H04-14" : "TX-H04-13"} wide={wide} onClick={next} testId="next" />;
    return (
      <>
        {prev ? <Btn kind="s" copy="TX-H04-12" wide={wide} onClick={back} testId="prev" /> : wide ? null : <span />}
        {primary}
      </>
    );
  };

  return (
    <>
      <main className="wrap pg">
        <div className="stack">
          <div className="g12">
            <div className="s8 o2 stack">
              <section className="sec" data-section="S2">
                {errs.length > 0 && <ErrorSummary count={errs.length} />}
                {failed && <div className="box b-risk" role="alert" data-testid="save-error"><div className="box-b"><p><Tx id="TX-CM-04" /></p></div></div>}
                {edit && <p className="note" data-testid="edit-note">{B3.editNote}</p>}
                {project?.status === "보완 요청" && project.reviewNote && (
                  <div className="box b-info" data-testid="review-note"><div className="box-b"><p className="strong">{B3.reviewNote}</p><p>{project.reviewNote}</p></div></div>
                )}
                <h2 className="t-h1" data-copy="TX-H04-01">{t("TX-H04-01")}</h2>
                <div className="steprow">
                  <ol className="steps wb-pc-only" aria-label="등록 단계">
                    {[1, 2, 3].map((n) => {
                      const cls = isDone(n) ? "done" : n === showStep ? "now" : undefined;
                      const mark = isDone(n) ? <Check className="ic" aria-hidden="true" /> : n;
                      return (
                        <li key={n} className={cls} aria-current={cls === "now" ? "step" : undefined}>
                          {isDone(n)
                            ? <Link className="stp" href={ROUTES.newProject(draftId, { step: n })} data-testid={`step-${n}`}><span className="n">{mark}</span>{names[n - 1]}</Link>
                            : <span className="stp"><span className="n">{mark}</span>{names[n - 1]}</span>}
                        </li>
                      );
                    })}
                  </ol>
                  <div className="mstep wb-mo-only">
                    <div className="mstep-r">
                      <p className="mstep-t" data-copy={STEP_M[showStep - 1]}>{t(STEP_M[showStep - 1])}</p>
                    </div>
                    <div className="bar" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={showStep} aria-label="등록 단계"><span style={{ width: `${Math.round((showStep / 3) * 100)}%` }} /></div>
                  </div>
                  {!edit && <p className="saved" data-copy="TX-CM-02">{t("TX-CM-02")}</p>}
                </div>
              </section>

              {!preview && (
                <section className="sec" data-section="S3">
                  <div className="card">
                    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
                      {step === 1 && (
                        <>
                          <div className="fld">
                            <label className="lab" htmlFor="f-title" data-copy="TX-H04-06">{t("TX-H04-06")}</label>
                            <input id="f-title" className={`in${has("title") ? " is-err" : ""}`} type="text" value={form.title} onChange={(e) => update({ title: e.target.value })}
                              aria-invalid={has("title") || undefined} aria-describedby={has("title") ? "f-title-e" : "f-title-h"} />
                            {has("title") && <FieldError id="f-title" copy="TX-H04-29" />}
                            <p className="help" id="f-title-h" data-copy="TX-H04-07">{t("TX-H04-07")}</p>
                          </div>
                          <div className="fld">
                            <label className="lab" htmlFor="f-category" data-copy="TX-H04-08">{t("TX-H04-08")}</label>
                            <div className="selw">
                              <select id="f-category" className={`in sel${has("category") ? " is-err" : ""}`} value={form.category} onChange={(e) => update({ category: e.target.value })}
                                aria-invalid={has("category") || undefined} aria-describedby={has("category") ? "f-category-e" : undefined}>
                                <option value="" />
                                {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                              </select>
                              <ChevronDown className="ic chev" aria-hidden="true" />
                            </div>
                            {has("category") && <FieldError id="f-category" copy="TX-H04-37" />}
                          </div>
                          <fieldset className="fld" tabIndex={-1} aria-invalid={has("workType") || undefined} aria-describedby={has("workType") ? "f-type-e" : undefined}>
                            <legend className="lab" data-copy="TX-H04-09">{t("TX-H04-09")}</legend>
                            <Choices name="workType" value={form.workType as "외주" | "상주"} onChange={(v) => update({ workType: v })} options={[
                              { value: "외주", label: <Tx id="TX-H04-10" /> }, { value: "상주", label: <Tx id="TX-H04-11" /> },
                            ]} />
                            {has("workType") && <FieldError id="f-type" copy="TX-H04-38" />}
                          </fieldset>
                        </>
                      )}
                      {step === 2 && (
                        <>
                          <div className="fld">
                            <label className="lab" htmlFor="f-desc" data-copy="TX-H04-18">{t("TX-H04-18")}</label>
                            <textarea id="f-desc" className={`in ta${has("description") ? " is-err" : ""}`} rows={5} value={form.description} onChange={(e) => update({ description: e.target.value })}
                              aria-invalid={has("description") || undefined} aria-describedby={has("description") ? "f-desc-e" : undefined} />
                            {has("description") && <FieldError id="f-desc" text={B3.errDescription} />}
                            <Btn kind="g" copy="TX-H04-19" onClick={() => setExample(!example)} testId="example-toggle" />
                            {example && <p className="note" data-testid="example">{B3.example}</p>}
                          </div>
                          <div className="fld">
                            <p className="lab" data-copy="TX-H04-20">{t("TX-H04-20")}</p>
                            <div className="frow">
                              <input ref={fileRef} type="file" className="sr" tabIndex={-1} aria-label={t("TX-H04-21")} data-testid="file-input"
                                onChange={(e) => { addFile(e.target.files?.[0]); e.target.value = ""; }} />
                              <Btn kind="s" copy="TX-H04-21" onClick={() => fileRef.current?.click()} testId="file-button"><Upload className="ic" aria-hidden="true" />{t("TX-H04-21")}</Btn>
                              {form.fileNames.map((n) => (
                                <span key={n} className="chip" data-testid="file-chip">{n}{" "}
                                  <button type="button" className="btn g sm" aria-label={`${n} ${B3.fileRemove}`} onClick={() => update({ fileNames: latest.current.fileNames.filter((x) => x !== n) })}>{B3.fileRemove}</button>
                                </span>
                              ))}
                            </div>
                            {fileError && <FieldError id="f-file" copy="TX-H04-31" />}
                            <p className="help">{B3.fileNote}</p>
                          </div>
                          <div className="fld">
                            <label className="lab" htmlFor="f-skills" data-copy="TX-H04-22">{t("TX-H04-22")}</label>
                            <input id="f-skills" className="in" type="text" value={form.skillsText} onChange={(e) => update({ skillsText: e.target.value })} aria-describedby="f-skills-h" />
                            <p className="help" id="f-skills-h" data-copy="TX-H04-42">{t("TX-H04-42")}</p>
                            {parseSkills(form.skillsText).length > 0 && <div className="chips">{parseSkills(form.skillsText).map((s) => <span key={s} className="chip">{s}</span>)}</div>}
                          </div>
                        </>
                      )}
                      {step === 3 && (
                        <>
                          <fieldset className="fld" tabIndex={-1} aria-invalid={has("budget") || undefined} aria-describedby={has("budget") ? "f-budget-e" : undefined}>
                            <legend className="lab"><span data-copy="TX-H04-23">{t("TX-H04-23")}</span> <Pending id="예산 필수" /></legend>
                            <Choices name="budgetKind" value={form.budgetKind} onChange={(v) => update({ budgetKind: v })} options={[
                              { value: "fixed", label: <Tx id="TX-H04-24" /> }, { value: "range", label: <Tx id="TX-H04-25" /> },
                            ]} />
                            {form.budgetKind === "fixed"
                              ? <MoneyInput id="f-min" value={form.budgetMin} onChange={(v) => update({ budgetMin: v })} invalid={has("budget")} label={t("TX-H04-24")} />
                              : (
                                <div className="frow">
                                  <MoneyInput id="f-min" value={form.budgetMin} onChange={(v) => update({ budgetMin: v })} invalid={has("budget")} label="금액 범위 최소" />
                                  <span aria-hidden="true">~</span>
                                  <MoneyInput id="f-max" value={form.budgetMax} onChange={(v) => update({ budgetMax: v })} invalid={has("budget")} label="금액 범위 최대" />
                                </div>
                              )}
                            {has("budget") && <FieldError id="f-budget" text={B3.errBudgetRange} />}
                          </fieldset>
                          <div className="fld">
                            <label className="lab" htmlFor="f-period" data-copy="TX-H04-26">{t("TX-H04-26")}</label>
                            <input id="f-period" className={`in${has("period") ? " is-err" : ""}`} type="text" value={form.period} onChange={(e) => update({ period: e.target.value })}
                              aria-invalid={has("period") || undefined} aria-describedby={has("period") ? "f-period-e" : undefined} />
                            {has("period") && <FieldError id="f-period" text={B3.errPeriod} />}
                          </div>
                          <div className="fld">
                            <label className="lab" htmlFor="f-mode" data-copy="TX-H04-27">{t("TX-H04-27")}</label>
                            <div className="selw">
                              <select id="f-mode" className={`in sel${has("workMode") ? " is-err" : ""}`} value={form.workMode} onChange={(e) => update({ workMode: e.target.value })}
                                aria-invalid={has("workMode") || undefined} aria-describedby={has("workMode") ? "f-mode-e" : undefined}>
                                <option value="" />
                                {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                              </select>
                              <ChevronDown className="ic chev" aria-hidden="true" />
                            </div>
                            {has("workMode") && <FieldError id="f-mode" text={B3.errWorkMode} />}
                          </div>
                          <div className="fld">
                            <label className="lab" htmlFor="f-deadline" data-copy="TX-H04-28">{t("TX-H04-28")}</label>
                            <input id="f-deadline" className={`in${has("recruitDeadline") ? " is-err" : ""}`} type="date" value={form.recruitDeadline} onChange={(e) => update({ recruitDeadline: e.target.value })}
                              aria-invalid={has("recruitDeadline") || undefined} aria-describedby={has("recruitDeadline") ? "f-deadline-e" : undefined} />
                            {has("recruitDeadline") && <FieldError id="f-deadline" copy="TX-H04-30" />}
                          </div>
                        </>
                      )}
                    </form>
                  </div>
                </section>
              )}

              {preview && (
                <section className="sec cond" data-section="S5">
                  {directDeal && <div className="box b-risk" role="alert" data-testid="deal-warning"><div className="box-b"><p className="strong" data-copy="TX-H04-36">{t("TX-H04-36")}</p></div></div>}
                  <p className="strong wb-pc-only" data-copy="TX-H04-16">{t("TX-H04-16")}</p>
                  <p className="strong wb-mo-only" data-copy="TX-H04-39">{t("TX-H04-39")}</p>
                  <ProjectPreview form={form} clientName={me.name} today={R.now()} />
                  <p className="note" data-copy="TX-H04-17">{t("TX-H04-17")}</p>
                </section>
              )}

              <section className="sec wb-pc-only" data-section="S4">
                <div className="actrow">{actions(false)}</div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <div className="mbar wb-mo-only" data-section="S4">
        <div className="bar-b">{actions(true)}</div>
      </div>
    </>
  );
}

function NewProject() {
  const params = useSearchParams();
  const router = useRouter();
  const { db, me, ready } = useDb();
  const id = params.get("id");
  const [skipAsk, setSkipAsk] = useState(false);
  const [freshAsk, setFreshAsk] = useState(false);

  // 권한(screens.yaml H-04 권한 없음): 로그인하지 않으면 로그인 유도, 클라이언트가 아니면 HOME 안내 띠 K-01
  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace(ROUTES.loginRequired("B-01"));
    else if (me.role !== "client") router.replace(ctaHref("B-01", me));
  }, [ready, me, router]);

  if (!ready || !db || !me || me.role !== "client") return <main className="wrap pg" />;

  const project = id ? db.projects.find((p) => p.id === id) ?? null : null;
  if (id && (!project || project.clientId !== me.id || !["임시 저장", "보완 요청", "모집 중"].includes(project.status))) return <Blocked />;

  // 다시 들어오면 이어 쓰기를 묻는다(02 예외 1행, TX-H04-32~34)
  const draft = !id && !skipAsk ? E.latestProjectDraft(db, me.id) : null;
  if (draft) {
    return (
      <main className="wrap pg" data-testid="resume-ask">
        <div className="stack"><div className="g12"><div className="s8 o2 stack">
          {freshAsk ? (
            <Confirm label="새로 쓰기" title={B3.freshAsk}>
              <Btn kind="d" wide onClick={() => { void R.exec("deleteProjectDraft", { projectId: draft.id }).then(() => { setFreshAsk(false); setSkipAsk(true); }, () => undefined); }} /* 삭제가 실패하면 확인 상자를 그대로 둔다 */ testId="fresh-ok">{B3.freshOk}</Btn>
              <Btn kind="s" copy="TX-H09-17" wide onClick={() => setFreshAsk(false)} testId="fresh-back" />
            </Confirm>
          ) : (
            <div className="confirm" role="group" aria-label="이어 쓰기">
              <p className="strong" data-copy="TX-H04-32">{t("TX-H04-32")}</p>
              <p className="note" data-testid="draft-title">{draft.title}</p>
              <div className="acts">
                <Btn kind="p" copy="TX-H04-33" wide onClick={() => router.replace(ROUTES.newProject(draft.id))} testId="resume" />
                <Btn kind="s" copy="TX-H04-34" wide onClick={() => setFreshAsk(true)} testId="fresh" />
              </div>
            </div>
          )}
        </div></div></div>
      </main>
    );
  }

  return <Editor me={me} project={project} />;
}

export default function NewProjectPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><NewProject /></Suspense>
    </Screen>
  );
}
