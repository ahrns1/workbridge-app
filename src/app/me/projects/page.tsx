"use client";
// H-16 내 프로젝트 목록. 정본: screens.yaml(screens2.yaml) H-16(S2~S4, extra_copy, states), 하이파이 H-16-a, b.
// 상태 필터는 그림의 4개(모집 중, 검수 중, 보완 요청, 반려)다. 그 밖의 상태는 "전체"에 보인다(확인 항목 B3-9).
// 행을 누르면 프로젝트 상세(클라이언트 보기). 임시 저장 행은 상세를 열 수 없어 등록 화면에서 이어 쓴다(확인 항목 B3-10).
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Band, Blocked, Btn, Choices, Empty, Header, Screen, Tx, t } from "@/components/ui";
import { B3 } from "@/copy/b3";
import { useDb } from "@/data/useStore";
import { PROJECT_FILTERS, myProjects } from "@/domain/display";
import * as E from "@/domain/engine";
import type { Project } from "@/domain/types";

const BADGE_COPY: Record<string, string> = { "모집 중": "TX-H16-05", "검수 중": "TX-H16-10", "보완 요청": "TX-H16-11", "반려": "TX-H16-08" };

function Mine() {
  const submitted = useSearchParams().get("submitted") === "1";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [filter, setFilter] = useState("");
  const [band, setBand] = useState(submitted);

  useEffect(() => {
    if (ready && !me) router.replace(ROUTES.loginRequired());
  }, [ready, me, router]);

  if (!ready || !db || !me) return <main className="wrap pg" />;
  if (me.role !== "client") return <Blocked copy="TX-CM-06" />;

  const all = myProjects(db.projects, me.id, "");
  const rows = myProjects(db.projects, me.id, filter);
  const options: [string, ReactNode][] = [["", <Tx key="all" id="TX-H16-04" />], ...PROJECT_FILTERS.map((s): [string, ReactNode] => [s, s])];

  const row = (p: Project) => (
    <Link key={p.id} className="pcard" href={p.status === "임시 저장" ? ROUTES.newProject(p.id) : ROUTES.project(p.id)} data-testid="my-project">
      <Badge status={p.status} prefix="프로젝트" copy={BADGE_COPY[p.status]} />
      <h3 className="pc-t">{p.title || B3.untitled}</h3>
      <dl className="pc-m">
        <div><dt data-copy="TX-H16-06">{t("TX-H16-06")}</dt><dd>{p.recruitDeadline || B3.noDate}</dd></div>
        <div><dt data-copy="TX-H16-07">{t("TX-H16-07")}</dt><dd>{E.validApplications(db, p.id).length}</dd></div>
        {p.status === "반려" && <div><dt data-copy="TX-H16-09">{t("TX-H16-09")}</dt><dd>{p.reviewNote}</dd></div>}
      </dl>
    </Link>
  );

  return (
    <main className="wrap pg">
      <div className="stack">
        {band && <Band testId="submitted-band" text={<Tx id="TX-H04-35" />} onClose={() => setBand(false)} />}
        <section className="sec" data-section="S2">
          <div className="rrow mo-stack">
            <h2 className="t-h1" data-copy="TX-H16-01">{t("TX-H16-01")}</h2>
            <Btn kind="p" copy="TX-H16-02" href={ROUTES.newProject()} testId="new-project" />
          </div>
        </section>
        {/* 모바일: 가로로 넘기는 칩 줄 */}
        <section className="sec wb-mo-only" data-section="S3">
          <div className="frow">
            <span className="lab" data-copy="TX-H16-03">{t("TX-H16-03")}</span>
            <div className="chips scroll" role="group" aria-label={t("TX-H16-03")}>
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
                <legend className="t-h3" data-copy="TX-H16-03">{t("TX-H16-03")}</legend>
                <Choices name="project-filter" value={filter} onChange={setFilter} column options={options.map(([value, label]) => ({ value, label }))} />
              </fieldset>
            </section>
          </aside>
          <div className="s9 stack">
            <section className="sec" data-section="S4">
              {all.length === 0 ? <Empty title={<Tx id="TX-H16-12" />} />
                : rows.length === 0 ? <Empty title={B3.noMatch} />
                : <div className="plist">{rows.map(row)}</div>}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function MyProjectsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Mine /></Suspense>
    </Screen>
  );
}
