"use client";
// H-25 알림함. 정본: screens2.yaml H-25(S2, S3, extra_copy, states, actions), 04_알림.md 이벤트 표와 단계 표 3~4행, 예외 1~3행, 하이파이 H-25-a~c.
// 알림을 누르면 읽음으로 바꾸고 04 이벤트 표의 도착 화면으로 간다. 대상이 끝났으면 도착하지 않고 그 알림 아래에 안내와 대체 행동을 보인다(H-25-c).
// 알림 내용 글은 모델에 없어 이번 판 전용 글이다(확인 항목 B4-1). 묶음 5, 6 화면이 도착지면 지금은 준비 중 안내가 받는다.
import { Info } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Btn, Empty, Header, Pending, Screen, Tx, t } from "@/components/ui";
import { useRequireLogin, useRun } from "@/components/b4";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { fill, ymd } from "@/domain/display";
import * as E from "@/domain/engine";
import { groupNotifications, notificationText, projectIdOf, rowDestination, targetEnded, unreadCount, type NotifRow } from "@/domain/notify";

function Inbox() {
  const params = useSearchParams();
  const router = useRouter();
  const { db, me, ready } = useDb();
  // H-25-c: 대상이 끝난 알림을 누른 직후의 모양. 주소 값 ended로 먼저 보일 수 있다.
  const [ended, setEnded] = useState<string | null>(params.get("ended"));
  const { run, error } = useRun();
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;

  const mine = db.notifications.filter((n) => n.userId === me.id);
  const rows = groupNotifications(db, mine);
  const unread = unreadCount(mine);

  const open = (row: NotifRow) => {
    const dead = targetEnded(db, row.latest);
    run((x, now) => E.markNotificationsRead(x, me.id, row.ids, now));
    if (dead) { setEnded(row.latest.id); return; }
    router.push(rowDestination(R.read(), me, row));
  };
  const category = (row: NotifRow) => db.projects.find((p) => p.id === projectIdOf(db, row.latest))?.category;

  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="g12">
          <div className="s8 o2 stack">
            {error}
            <section className="sec" data-section="S2">
              <div className="rrow">
                <h2 className="t-h1" data-copy="TX-H25-01">{t("TX-H25-01")}</h2>
                <Btn kind="g" copy="TX-H25-03" href={ROUTES.notificationSettings} testId="settings" />
              </div>
              <p className="note" data-copy="TX-H25-02" data-testid="unread-count">{fill(t("TX-H25-02"), unread)}</p>
            </section>
            <section className="sec" data-section="S3">
              {rows.length === 0 ? (
                <Empty title={<Tx id="TX-H25-04" />} />
              ) : (
                <>
                  <div className="card">
                    <ul className="nlist">
                      {rows.map((row) => {
                        const unreadRow = row.ids.some((id) => db.notifications.find((n) => n.id === id)?.readAt == null);
                        const showEnded = ended !== null && row.ids.includes(ended) && targetEnded(db, row.latest);
                        return (
                          <li key={row.latest.id} className={`nrow${unreadRow ? " unread" : ""}`} data-testid="notification" data-event={row.latest.eventId} data-unread={unreadRow ? "1" : "0"} data-count={row.count}>
                            <Link className="nlink" href={rowDestination(db, me, row)} onClick={(e) => { e.preventDefault(); open(row); }}>
                              <span className={`udot${unreadRow ? "" : " off"}`} aria-hidden="true" />
                              <span className="ntext">{notificationText(db, row)}</span>
                              <span className="meta">{ymd(row.latest.createdAt)}</span>
                            </Link>
                            {showEnded && (
                              <div className="box b-info" data-testid="ended-box">
                                <Info className="ic" aria-hidden="true" />
                                <div className="box-b">
                                  <p data-copy="TX-H25-05">{t("TX-H25-05")}</p>
                                  {me.role === "partner" && <div><Btn kind="s" copy="TX-H25-06" href={ROUTES.projects(category(row))} testId="same-category" /></div>}
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div className="badges"><Pending id="알림 보관" /></div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function NotificationsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Inbox /></Suspense>
    </Screen>
  );
}
