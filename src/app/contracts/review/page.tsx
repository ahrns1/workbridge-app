"use client";
// H-23 리뷰 작성 화면. 정본: screens2.yaml H-23(S2~S4, extra_copy, states, drawn a~d), 06_리뷰.md 리뷰 자격 표와 단계 표 1~4행, 하이파이 H-23-a~d.
// 필수는 전체 별점과 항목 4개다(후기는 선택, 확인 항목 B5-13). 제출은 되돌릴 수 없어 확인 상자(CP-10)를 거친다(개발 참고 10절, 확인 항목 B5-8).
// 리뷰 기한은 하이파이 미확정 표지를 그대로 보인다(길이는 시험용 값, 개발 참고 4절).
import { Info, Star, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Blocked, Btn, Confirm, Header, Screen, Tx, t } from "@/components/ui";
import { ErrorSummary } from "@/components/form";
import { useConfirmFocus, useRequireLogin, useRun } from "@/components/b4";
import { B5, PROFANITY } from "@/copy/b5";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { maskName, ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { DAY_MS, TEST_VALUES } from "@/domain/testValues";

const CLIENT_ITEMS = ["TX-H23-09", "TX-H23-10", "TX-H23-11", "TX-H23-12"];
const PARTNER_ITEMS = ["TX-H23-13", "TX-H23-14", "TX-H23-15", "TX-H23-16"];

function Stars({ name, value, onChange, small, label }: { name: string; value: number; onChange: (n: number) => void; small?: boolean; label: string }) {
  return (
    <div className="stars" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={`star${small ? " sm" : ""}${n <= value ? " is-on" : ""}`}>
          <input className="sr" type="radio" name={name} checked={n === value} onChange={() => onChange(n)} data-testid={`${name}-${n}`} />
          <Star aria-hidden="true" />
          <span className="sr">{n}</span>
        </label>
      ))}
    </div>
  );
}

function View() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [stars, setStars] = useState(0);
  const [items, setItems] = useState([0, 0, 0, 0]);
  const [text, setText] = useState("");
  const [missing, setMissing] = useState(0);
  const [ask, setAsk] = useState(false);
  const { run, error } = useRun();
  const askRef = useConfirmFocus(ask);
  useRequireLogin(ready, !!me);

  const c = db?.contracts.find((x) => x.id === id);
  const mine = db && me && c ? E.myReviewOf(db, c.id, me.id) : null;
  const published = !!mine && mine.publishedAt !== null;
  useEffect(() => { if (published) router.replace(ROUTES.reviews); }, [published, router]);

  if (!ready || !db || !me) return <main className="wrap pg" />;
  if (!c) return <Blocked />;
  if (me.id !== c.clientId && me.id !== c.partnerId) return <Blocked copy="TX-CM-09" />;
  if (published) return <main className="wrap pg" />;
  const isClient = me.id === c.clientId;
  const p = db.projects.find((x) => x.id === c.projectId);
  const other = db.accounts.find((a) => a.id === (isClient ? c.partnerId : c.clientId));
  const state = E.reviewState(db, c, me.id, R.now());
  const labels = isClient ? CLIENT_ITEMS : PARTNER_ITEMS;
  const flagged = E.looksLikeDirectDeal(text) || PROFANITY.some((w) => text.includes(w));

  const head = (
    <section className="sec" data-section="S2">
      <h2 className="t-h1" data-copy="TX-H23-01">{t("TX-H23-01")}</h2>
      <div className="sumrow"><span className="strong" data-testid="project-title">{p?.title}</span><span className="meta">{maskName(other?.name ?? "")}</span></div>
      <dl className="kvs c1"><div className="kv"><dt data-copy="TX-H23-02">{t("TX-H23-02")}</dt><dd data-testid="review-due">{(() => { const due = E.reviewDueAt(c); return due === null ? "-" : B5.reviewDue.replace("{date}", ymd(due)).replace("{n}", String(TEST_VALUES.reviewDeadlineMs / DAY_MS)); })()}</dd></div></dl>
    </section>
  );

  let body: React.ReactNode;
  if (state.kind === "blocked") {
    // states 권한 없음: S3, S4 대신 TX-H23-17과 사유 하나, TX-CM-10
    body = (
      <section className="sec" data-section="S3">
        <div className="card" data-testid="review-blocked">
          <p className="strong" data-copy="TX-H23-17">{t("TX-H23-17")}</p>
          {state.copy && <p data-copy={state.copy}>{t(state.copy)}</p>}
          <div><Btn kind="s" copy="TX-CM-10" href="/" /></div>
        </div>
      </section>
    );
  } else if (state.kind === "waiting") {
    body = (
      <section className="sec" data-section="S3">
        <div className="box b-info" data-testid="review-waiting">
          <Info className="ic" aria-hidden="true" />
          <div className="box-b"><p data-copy="TX-H23-21">{t("TX-H23-21")}</p></div>
        </div>
      </section>
    );
  } else {
    const submit = () => {
      const miss = (stars ? 0 : 1) + items.filter((v) => !v).length;
      setMissing(miss);
      if (miss > 0) return;
      setAsk(true);
    };
    const doSubmit = () => {
      setAsk(false);
      // 같은 요청 두 번은 한 번만 처리한다(R-05)
      run("submitReview", { contractId: c.id, input: { stars, items, text }, requestKey: `review:${c.id}:${me.id}` }, () => {
        const r = E.myReviewOf(R.read(), c.id, me.id);
        if (r?.publishedAt) router.push(ROUTES.reviews);
      });
    };
    body = (
      <>
        <section className="sec" data-section="S3">
          {missing > 0 && <ErrorSummary count={missing} />}
          <div className="card">
            <div className="form">
              <fieldset className="fld">
                <legend className="lab" data-copy="TX-H23-03">{t("TX-H23-03")}</legend>
                <Stars name="all" value={stars} onChange={setStars} label={t("TX-H23-03")} />
                {missing > 0 && !stars && <p className="ferr" role="alert"><TriangleAlert className="ic" aria-hidden="true" /><span>{B5.reviewStarsLabel}</span></p>}
              </fieldset>
              <fieldset className="fld">
                <legend className="lab" data-copy="TX-H23-04">{t("TX-H23-04")}</legend>
                <div className="rates">
                  {labels.map((l, i) => (
                    <div key={l} className="rate">
                      <span className="lab" data-copy={l}>{t(l)}</span>
                      <Stars name={`r${i}`} small value={items[i]} onChange={(n) => setItems(items.map((v, k) => (k === i ? n : v)))} label={t(l)} />
                    </div>
                  ))}
                </div>
              </fieldset>
              <div className="fld">
                <label className="lab" htmlFor="r-text" data-copy="TX-H23-05">{t("TX-H23-05")}</label>
                <textarea id="r-text" className="in ta" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
                <p className="help" data-copy="TX-H23-06">{t("TX-H23-06")}</p>
              </div>
            </div>
          </div>
        </section>
        <section className="sec" data-section="S4">
          {ask && (
            <div ref={askRef} tabIndex={-1} data-testid="confirm-box" onKeyDown={(e) => { if (e.key === "Escape") setAsk(false); }}>
              <Confirm label="리뷰 제출 확인" title={<Tx id="TX-H23-07" />} body={flagged ? <span data-testid="pii-warning">{B5.reviewPii}</span> : undefined}>
                <Btn kind="p" wide onClick={doSubmit} testId="confirm-ok">{B5.reviewOk}</Btn>
                <Btn kind="s" wide onClick={() => setAsk(false)} testId="confirm-back">{B5.back}</Btn>
              </Confirm>
            </div>
          )}
          {!ask && (
            <div className="box b-warn">
              <TriangleAlert className="ic" aria-hidden="true" />
              <div className="box-b"><p data-copy="TX-H23-07">{t("TX-H23-07")}</p></div>
            </div>
          )}
          <div className="actrow end mo-stack"><Btn kind="p" copy="TX-H23-08" onClick={submit} testId="submit" /></div>
        </section>
      </>
    );
  }

  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="g12">
          <div className="s8 o2 stack">
            {error}
            {head}
            {body}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ReviewPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
