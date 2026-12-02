"use client";
// H-24 받은 리뷰. 정본: screens2.yaml H-24(S2, S3, extra_copy, states, drawn a~c), 06_리뷰.md 단계 표 5~6행, 하이파이 H-24-a~c.
// 공개된 리뷰만 보인다. 운영자가 가린 리뷰는 후기 자리에 TX-H24-08을 보인다. 답글은 한 번만 쓴다. 신고는 운영자 검토로 보낸다(운영자 화면은 묶음 6).
// 답글 입력칸과 평점 글은 모델에 글이 없어 이번 판 전용 글이다(확인 항목 B5-9).
import { Star, TriangleAlert } from "lucide-react";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Btn, Empty, Header, Pending, Screen, Tx, t } from "@/components/ui";
import { useRequireLogin, useRun } from "@/components/b4";
import { B5 } from "@/copy/b5";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { maskName, ymd } from "@/domain/display";
import * as E from "@/domain/engine";

/** 평점 별은 채워서 보인다(.star.is-on과 같은 색) */
const STAR_FILL = { fill: "currentColor", color: "var(--wb-status-attention-fg)" } as const;

function View() {
  const { db, me, ready } = useDb();
  const [replying, setReplying] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [err, setErr] = useState(false);
  const { run, error } = useRun();
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;

  const rating = E.ratingOf(db, me.id);
  const write = E.reviewableContract(db, me.id, R.now());
  const list = db.reviews.filter((r) => r.targetId === me.id && r.publishedAt !== null).sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0) || b.id.localeCompare(a.id));
  const sendReply = (reviewId: string) => {
    if (!text.trim()) return setErr(true);
    const body = text;
    setErr(false); setReplying(null); setText("");
    run((x, now) => E.replyToReview(x, me.id, reviewId, body, now));
  };

  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="g12">
          <div className="s8 o2 stack">
            {error}
            <section className="sec" data-section="S2">
              <div className="rrow">
                <h2 className="t-h1" data-copy="TX-H24-01">{t("TX-H24-01")}</h2>
                {write && <Btn kind="s" copy="TX-H24-03" href={ROUTES.reviewWrite(write.id)} testId="write-review" />}
              </div>
              {/* 받은 리뷰가 없으면 평점 줄을 두지 않는다. 빈 글은 S3에 한 번만 보인다(하이파이 H-24-b, 대조 다-13). */}
              {list.length > 0 && (
                <dl className="kvs c1">
                  <div className="kv">
                    <dt data-copy="TX-H24-02">{t("TX-H24-02")}</dt>
                    <dd>{rating
                      ? <span className="score" data-testid="rating"><Star className="ic" style={STAR_FILL} aria-hidden="true" />{B5.rating.replace("{avg}", rating.avg.toFixed(1)).replace("{n}", String(rating.count))}</span>
                      : "-"}</dd>
                  </div>
                </dl>
              )}
            </section>
            <section className="sec" data-section="S3">
              {list.length === 0 ? (
                <Empty title={<Tx id="TX-H24-07" />} />
              ) : (
                <>
                  <div className="plist">
                    {list.map((r) => {
                      const author = db.accounts.find((a) => a.id === r.authorId);
                      const c = db.contracts.find((x) => x.id === r.contractId);
                      const p = db.projects.find((x) => x.id === c?.projectId);
                      return (
                        <div key={r.id} className="card" data-testid="review" data-hidden={r.hidden ? "1" : "0"}>
                          <div className="ac-h"><span className="strong">{maskName(author?.name ?? "")}</span><span className="meta">{ymd(r.publishedAt!)}</span></div>
                          <p className="meta">{p?.title}</p>
                          <span className="score"><Star className="ic" style={STAR_FILL} aria-hidden="true" />{r.stars}</span>
                          {r.hidden ? <p data-copy="TX-H24-08" data-testid="review-hidden">{t("TX-H24-08")}</p> : <p data-testid="review-text">{r.text}</p>}
                          {r.reply && (
                            <div className="reply" data-testid="reply">
                              <p className="lab" data-copy="TX-H24-06">{t("TX-H24-06")}</p>
                              <p>{r.reply.text}</p>
                            </div>
                          )}
                          {replying === r.id && (
                            <div className="fld" data-testid="reply-box">
                              <label className="lab" htmlFor={`reply-${r.id}`}>{B5.reviewReplyLabel}</label>
                              <textarea id={`reply-${r.id}`} className={`in ta${err ? " is-err" : ""}`} rows={3} value={text} onChange={(e) => setText(e.target.value)} />
                              {err && <p className="ferr" role="alert" data-testid="reply-error"><TriangleAlert className="ic" aria-hidden="true" /><span>{B5.reviewReplyEmpty}</span></p>}
                              <div className="frow">
                                <Btn kind="p" onClick={() => sendReply(r.id)} testId="reply-send">{B5.reviewReplySend}</Btn>
                                <Btn kind="s" onClick={() => { setReplying(null); setErr(false); }}>{B5.back}</Btn>
                              </div>
                            </div>
                          )}
                          {!r.hidden && (
                            <div className="frow">
                              {!r.reply && replying !== r.id && <Btn kind="g" copy="TX-H24-04" onClick={() => { setReplying(r.id); setText(""); setErr(false); }} testId="reply-open" />}
                              {r.reported
                                ? <span className="note" data-testid="reported">{B5.reviewReported}</span>
                                : <Btn kind="g" copy="TX-H24-05" onClick={() => run((x) => E.reportReview(x, me.id, r.id))} testId="report-review" />}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="badges"><Pending id="답글" /></div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ReviewsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
