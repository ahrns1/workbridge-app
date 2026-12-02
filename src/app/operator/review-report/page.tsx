"use client";
// H-33 리뷰 신고 검토(운영자). 정본: screens3.yaml H-33(S2, S3, extra_copy, states, drawn a, b), 06_리뷰.md 06:45-47, 하이파이 H-33-a, b.
// id가 없으면 신고 대기 목록(확인 항목 B6-1). 위반으로 가리는 판정은 되돌릴 수 없어 확인 상자 뒤에 실행한다(확인 항목 B6-10).
// 신고 사유 종류와 결과 알림은 [미확정 신고 사유]로 둔다.
import { Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Blocked, Btn, Pending, t } from "@/components/ui";
import { useRun } from "@/components/b4";
import { NoteBox, OpFrame, OpQueue, OpShell, useAsk } from "@/components/op";
import { B6 } from "@/copy/b6";
import { maskName, ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { pendingReviewReports } from "@/domain/operator";

const STAR_FILL = { fill: "currentColor", color: "var(--wb-status-attention-fg)" } as const;

function View() {
  const id = useSearchParams().get("id") ?? "";
  const { run, error } = useRun();
  const { setAsk, box } = useAsk();
  const [result, setResult] = useState<"" | "위반" | "위반 아님">("");

  return (
    <OpShell>
      {({ db, me }) => {
        const projectOf = (contractId: string) => {
          const c = db.contracts.find((x) => x.id === contractId);
          return db.projects.find((p) => p.id === c?.projectId)?.title ?? "";
        };
        if (!id) {
          return (
            <OpQueue
              titleCopy="TX-H33-01"
              section="S2"
              rows={pendingReviewReports(db).map((r) => ({
                id: r.id, title: projectOf(r.contractId), href: ROUTES.opReviewReport(r.id),
                meta: [`${B6.reviewer}: ${maskName(db.accounts.find((a) => a.id === r.authorId)?.name ?? "")}`, `${r.stars}점`],
              }))}
            />
          );
        }
        const r = db.reviews.find((x) => x.id === id);
        if (!r) return <Blocked />;
        const author = db.accounts.find((a) => a.id === r.authorId);
        const done: "" | "위반" | "위반 아님" | "이미" = result || (r.reported ? "" : r.hidden ? "위반" : "이미");
        const back = <Btn kind="s" copy="TX-H32-18" wide href={ROUTES.opReviewReport()} testId="to-queue" />;
        const decide = (d: "위반" | "위반 아님") => run((x) => E.moderateReview(x, me.id, r.id, d), () => setResult(d));
        const hidden = r.hidden || result === "위반";

        const side = done === "" ? (
          <div className="acts">
            <Btn kind="d" copy="TX-H33-03" wide testId="hide" onClick={() => setAsk({ label: "리뷰 가리기 확인", title: B6.hideAsk, ok: B6.hideOk, onOk: () => decide("위반") })} />
            <Btn kind="s" copy="TX-H33-04" wide testId="keep" onClick={() => decide("위반 아님")} />
          </div>
        ) : (
          <>
            <NoteBox testId="result-note">
              {done === "위반" && <p data-copy="TX-H33-05">{t("TX-H33-05")}</p>}
              {done === "위반 아님" && <p data-copy="TX-H33-06">{t("TX-H33-06")}</p>}
              {done === "이미" && <p>{B6.doneAlready}</p>}
            </NoteBox>
            {back}
          </>
        );

        return (
          <OpFrame
            section="S3"
            top={<>{box}{error}</>}
            side={side}
            main={
              <section className="sec" data-section="S2">
                <h2 className="t-h1" data-copy="TX-H33-01">{t("TX-H33-01")}</h2>
                <div className="card" data-testid="reported-review" data-hidden={hidden ? "1" : "0"}>
                  <div className="ac-h"><span className="strong">{maskName(author?.name ?? "")}</span><span className="meta">{ymd(r.createdAt)}</span></div>
                  <p className="meta">{projectOf(r.contractId)}</p>
                  <span className="score"><Star className="ic" style={STAR_FILL} aria-hidden="true" />{r.stars}</span>
                  {hidden ? <p className="muted" data-copy="TX-H24-08">{t("TX-H24-08")}</p> : <p data-testid="review-text">{r.text}</p>}
                  <dl className="kvs c1">
                    <div className="kv"><dt data-copy="TX-H33-02">{t("TX-H33-02")}</dt><dd><Pending id="신고 사유" /></dd></div>
                  </dl>
                </div>
              </section>
            }
          />
        );
      }}
    </OpShell>
  );
}

export default function OperatorReviewReportPage() {
  return <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>;
}
