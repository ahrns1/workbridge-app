"use client";
// H-02 프로젝트 찾기. 정본: screens.yaml H-02(S2~S6, 빈 화면), 하이파이 H-02-a, b.
// 권한(screens.yaml H-02 권한 없음): 로그인하지 않은 사람은 로그인 유도 화면, 클라이언트는 HOME 안내 띠 K-02.
// 주소의 q 값은 검색어(상태 바로가기 H-02-b)다. category 값은 프로젝트 상세 S6 "같은 분야 프로젝트 더 보기"가 분야 필터를 건 채 열 때 쓴다(DD-07).
import { ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ROUTES, ctaHref } from "@/app/routes";
import { Btn, Empty, Header, ProjectCard, Screen, Tx, t } from "@/components/ui";
import { useDb } from "@/data/useStore";
import { BUDGET_RANGES, EMPTY_QUERY, filterOptions, fill, searchProjects, type SearchQuery, type Sort } from "@/domain/display";

const PAGE = 10;
const SORTS: [Sort, string][] = [["추천순", "TX-H02-13"], ["최신 등록순", "TX-H02-14"], ["모집 마감일순", "TX-H02-15"]];

function Select({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="fld">
      <label className="lab" htmlFor={id} data-copy={label}>{t(label)}</label>
      <div className="selw">
        <select id={id} className="in sel" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">전체</option>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <ChevronDown className="ic chev" aria-hidden="true" />
      </div>
    </div>
  );
}

function Find() {
  const { db, me, ready } = useDb();
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState<SearchQuery>({ ...EMPTY_QUERY, category: params.get("category") ?? "", q: params.get("q") ?? "" });
  const [text, setText] = useState(params.get("q") ?? "");
  const [shown, setShown] = useState(PAGE);
  const [sheet, setSheet] = useState(false);

  // 권한
  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace(ROUTES.loginRequired("B-02"));
    else if (me.role !== "partner") router.replace(ctaHref("B-02", me));
  }, [ready, me, router]);

  const results = useMemo(() => (db ? searchProjects(db.projects, query, me) : []), [db, query, me]);
  const opts = useMemo(() => (db ? filterOptions(db.projects) : { category: [], period: [], workMode: [] }), [db]);
  if (!ready || !me || me.role !== "partner") return <main className="wrap pg" />;

  const set = (patch: Partial<SearchQuery>) => { setQuery({ ...query, ...patch }); setShown(PAGE); };
  const reset = () => { setQuery({ ...EMPTY_QUERY, sort: query.sort }); setText(""); setShown(PAGE); };
  const pairs = (xs: string[]): [string, string][] => xs.map((x) => [x, x]);
  const chosen = [query.category, BUDGET_RANGES.find((r) => r.id === query.budget)?.label, query.period, query.workMode].filter(Boolean) as string[];

  const filters = (suffix: string) => (
    <>
      <Select id={`f0-${suffix}`} label="TX-H02-06" value={query.category} options={pairs(opts.category)} onChange={(v) => set({ category: v })} />
      <Select id={`f1-${suffix}`} label="TX-H02-07" value={query.budget} options={BUDGET_RANGES.map((r) => [r.id, r.label])} onChange={(v) => set({ budget: v as SearchQuery["budget"] })} />
      <Select id={`f2-${suffix}`} label="TX-H02-08" value={query.period} options={pairs(opts.period)} onChange={(v) => set({ period: v })} />
      <Select id={`f3-${suffix}`} label="TX-H02-09" value={query.workMode} options={pairs(opts.workMode)} onChange={(v) => set({ workMode: v })} />
      <Btn kind="g" copy="TX-H02-10" onClick={reset} testId={`reset-${suffix}`} />
    </>
  );

  return (
    <main className="wrap pg">
      <div className="stack">
        <section className="sec" data-section="S2">
          <h2 className="t-h1" data-copy="TX-H02-01">{t("TX-H02-01")}</h2>
          <form className="srch" onSubmit={(e) => { e.preventDefault(); set({ q: text }); }} role="search">
            <div className="fld grow">
              <label className="lab" htmlFor="q" data-copy="TX-H02-02">{t("TX-H02-02")}</label>
              <input id="q" className="in" type="text" value={text} onChange={(e) => setText(e.target.value)} aria-describedby="q-help" />
              <p className="help" id="q-help" data-copy="TX-H02-03">{t("TX-H02-03")}</p>
            </div>
            <Btn kind="p" copy="TX-H02-04" type="submit" testId="search" />
          </form>
        </section>

        {/* 모바일: 필터 설정 버튼과 고른 조건 칩. 누르면 필터 목록이 열린다(screens.yaml H-02 S3 mobile) */}
        <section className="sec wb-mo-only" data-section="S3">
          <div className="frow">
            <button type="button" className="btn s" data-copy="TX-H02-11" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>{t("TX-H02-11")}</button>
            {chosen.length > 0 && <div className="chips">{chosen.map((c) => <span key={c} className="chip">{c}</span>)}</div>}
          </div>
          {sheet && <div className="card filt">{filters("mo")}</div>}
        </section>

        <div className="g12">
          <aside className="s3 wb-pc-only">
            <section className="sec filt" data-section="S3">
              <h3 className="t-h3" data-copy="TX-H02-05">{t("TX-H02-05")}</h3>
              {filters("pc")}
            </section>
          </aside>
          <div className="s9 stack">
            <section className="sec" data-section="S4">
              <div className="rrow">
                <p className="cnt" data-copy="TX-H02-12" data-testid="count">{fill(t("TX-H02-12"), results.length)}</p>
                <div className="selw">
                  <select id="sort" className="in sel" aria-label="정렬" value={query.sort} onChange={(e) => set({ sort: e.target.value as Sort })}>
                    {SORTS.map(([v, id]) => <option key={v} value={v} data-copy={id}>{t(id)}</option>)}
                  </select>
                  <ChevronDown className="ic chev" aria-hidden="true" />
                </div>
              </div>
            </section>
            <section className="sec" data-section="S5">
              {results.length > 0 ? (
                <div className="plist">{results.slice(0, shown).map((p) => <ProjectCard key={p.id} p={p} />)}</div>
              ) : (
                <Empty title={<Tx id="TX-H02-20" />} body={<Tx id="TX-H02-21" />} action={<Btn kind="g" copy="TX-H02-10" onClick={reset} testId="reset-empty" />} />
              )}
            </section>
            {/* 더 보기: 더 불러올 카드가 있을 때만 보인다 */}
            {results.length > shown && (
              <section className="sec" data-section="S6"><div className="center"><Btn kind="s" copy="TX-H02-19" onClick={() => setShown(shown + PAGE)} /></div></section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ProjectsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Find /></Suspense>
    </Screen>
  );
}
