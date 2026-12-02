"use client";
// H-06 지원자 목록. 정본: screens.yaml H-06(S2~S4, extra_copy, states), 05_계약_결제.md 단계 표 1행, 하이파이 H-06-a, b.
// 지원자 비교 표: PC는 표, 모바일은 카드 1열(같은 항목 순서). 미선정, 지원 취소, 지원 종료는 표 아래 접힌 묶음(확인 항목 B4-4).
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Empty, Header, Screen, Tx, t, won } from "@/components/ui";
import { useRequireLogin } from "@/components/b4";
import { B4 } from "@/copy/b4";
import { useDb } from "@/data/useStore";
import { applicantGroups, fill, maskName, type ApplicantSort } from "@/domain/display";
import type { Application } from "@/domain/types";
import { ChevronDown } from "lucide-react";

const SORTS: ApplicantSort[] = ["지원순", "제안 금액 낮은순"];
const SORT_COPY: Record<ApplicantSort, string> = { "지원순": "TX-H06-07", "제안 금액 낮은순": "TX-H06-08" };

function StatusBadge({ a }: { a: Application }) {
  return a.status === "제출됨" ? <Badge status="제출됨" copy="TX-H06-15" /> : <Badge status={a.status} />;
}

function List() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { db, me, ready } = useDb();
  const [sort, setSort] = useState<ApplicantSort>("지원순");
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;

  const p = db.projects.find((x) => x.id === id);
  if (!p || p.status === "임시 저장") return <Blocked />;
  if (me.role === "partner") return <Blocked copy="TX-CM-06" />;
  if (me.id !== p.clientId) return <Blocked copy="TX-CM-08" />;

  const { main, folded } = applicantGroups(db.applications, p.id, sort);
  const nameOf = (a: Application) => maskName(db.accounts.find((x) => x.id === a.partnerId)?.name ?? "");
  const portfolio = (a: Application) => db.accounts.find((x) => x.id === a.partnerId)?.profile.portfolioNames.join(", ") || B4.noDate;
  const amount = (a: Application) => (a.proposedAmount != null ? won(a.proposedAmount) : B4.noDate);
  const rating = <span className="muted" data-copy="TX-H06-17">{t("TX-H06-17")}</span>;
  const open = (a: Application) => router.push(ROUTES.application(a.id));

  const table = (rows: Application[], label: string) => (
    <>
      <div className="tbl wb-pc-only">
        <table data-testid={label}>
          <thead>
            <tr>
              {["TX-H06-09", "TX-H06-10", "TX-H06-11", "TX-H06-12", "TX-H06-13", "TX-H06-14"].map((c) => <th key={c} scope="col" data-copy={c}>{t(c)}</th>)}
              <th scope="col"><span className="sr">{t("TX-H06-16")}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} data-testid="applicant-row" data-status={a.status}>
                <th scope="row">{nameOf(a)}</th>
                <td className="num">{amount(a)}</td>
                <td>{a.period}</td>
                <td>{rating}</td>
                <td>{portfolio(a)}</td>
                <td><StatusBadge a={a} /></td>
                <td><Btn kind="s" copy="TX-H06-16" onClick={() => open(a)} testId="view-applicant" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="plist wb-mo-only">
        {rows.map((a) => (
          <div key={a.id} className="card" data-testid="applicant-card" data-status={a.status}>
            <div className="ac-h"><span className="strong">{nameOf(a)}</span><StatusBadge a={a} /></div>
            <dl className="kvs c1">
              <div className="kv"><dt data-copy="TX-H06-10">{t("TX-H06-10")}</dt><dd>{amount(a)}</dd></div>
              <div className="kv"><dt data-copy="TX-H06-11">{t("TX-H06-11")}</dt><dd>{a.period}</dd></div>
              <div className="kv"><dt data-copy="TX-H06-12">{t("TX-H06-12")}</dt><dd>{rating}</dd></div>
              <div className="kv"><dt data-copy="TX-H06-13">{t("TX-H06-13")}</dt><dd>{portfolio(a)}</dd></div>
            </dl>
            <Btn kind="s" wide copy="TX-H06-16" onClick={() => open(a)} testId="view-applicant-m" />
          </div>
        ))}
      </div>
    </>
  );

  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="stack">
          <section className="sec" data-section="S2">
            <h2 className="t-h1" data-copy="TX-H06-01">{t("TX-H06-01")}</h2>
            <div className="sumrow">
              {p.status === "모집 중" ? <Badge status="모집 중" copy="TX-H06-02" /> : <Badge status={p.status} />}
              <span className="strong" data-testid="project-title">{p.title}</span>
              <span className="meta"><span data-copy="TX-H06-03">{t("TX-H06-03")}</span> <span>{p.recruitDeadline}</span></span>
              <Btn kind="g" copy="TX-H06-04" href={ROUTES.project(p.id)} testId="to-project" />
            </div>
          </section>
          {main.length === 0 && folded.length === 0 ? (
            <section className="sec" data-section="S4">
              <Empty
                title={<Tx id="TX-H06-18" />}
                body={<span data-copy="TX-H06-19">{fill(t("TX-H06-19"), p.recruitDeadline)}</span>}
                action={<Btn kind="p" copy="TX-H06-20" href={ROUTES.project(p.id)} testId="empty-to-project" />}
              />
            </section>
          ) : (
            <>
              <section className="sec" data-section="S3">
                <div className="rrow">
                  <p className="cnt" data-copy="TX-H06-05" data-testid="applicant-count">{fill(t("TX-H06-05"), main.length)}</p>
                  <div className="frow">
                    <label className="lab" htmlFor="o-sort" data-copy="TX-H06-06">{t("TX-H06-06")}</label>
                    <div className="selw">
                      <select id="o-sort" className="in sel" value={sort} onChange={(e) => setSort(e.target.value as ApplicantSort)}>
                        {SORTS.map((s) => <option key={s} value={s}>{t(SORT_COPY[s])}</option>)}
                      </select>
                      <ChevronDown className="ic chev" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </section>
              <section className="sec" data-section="S4">
                {main.length > 0 ? table(main, "applicants") : <p className="note">{fill(t("TX-H06-05"), 0)}</p>}
                {folded.length > 0 && (
                  <details className="fold" data-testid="folded">
                    <summary>{B4.foldedLabel} {folded.length}</summary>
                    {table(folded, "folded-applicants")}
                  </details>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function ApplicantsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><List /></Suspense>
    </Screen>
  );
}
