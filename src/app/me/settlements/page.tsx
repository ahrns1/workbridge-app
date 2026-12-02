"use client";
// H-22 정산 내역. 정본: screens2.yaml H-22(S2, S3, extra_copy, states, drawn a), 05_계약_결제.md 단계 표 11행, 하이파이 H-22-a.
// 파트너만 본다. 수수료, 거래 증빙, 지급 실패는 하이파이 미확정 표지를 그대로 보인다. 지급 계좌는 받지 않고 가린 자리표시만 보인다(확인 항목 B5-6).
import { Suspense } from "react";
import { Btn, Empty, Header, Pending, Screen, Tx, t, won } from "@/components/ui";
import { useRequireLogin } from "@/components/b4";
import { B5 } from "@/copy/b5";
import { useDb } from "@/data/useStore";

function View() {
  const { db, me, ready } = useDb();
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;
  if (me.role !== "partner") {
    // states 권한 없음: 클라이언트가 열면 TX-H22-08과 TX-CM-10
    return (
      <main className="wrap pg" data-testid="blocked">
        <Empty title={<Tx id="TX-H22-08" />} action={<Btn kind="s" copy="TX-CM-10" href="/" />} />
      </main>
    );
  }
  const rows = db.settlements.filter((s) => s.partnerId === me.id).sort((a, b) => b.at - a.at || b.id.localeCompare(a.id));
  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="g12">
          <div className="s8 o2 stack">
            <section className="sec" data-section="S2">
              <h2 className="t-h1" data-copy="TX-H22-01">{t("TX-H22-01")}</h2>
            </section>
            <section className="sec" data-section="S3">
              {rows.length === 0 ? (
                <Empty title={<Tx id="TX-H22-07" />} />
              ) : (
                <>
                  <div className="plist">
                    {rows.map((r) => {
                      const c = db.contracts.find((x) => x.id === r.contractId);
                      const p = db.projects.find((x) => x.id === c?.projectId);
                      return (
                        <div key={r.id} className="card" data-testid="settlement">
                          <h3 className="t-h3" data-testid="settlement-title">{p?.title}</h3>
                          <dl className="kvs c3">
                            <div className="kv"><dt data-copy="TX-H22-02">{t("TX-H22-02")}</dt><dd>{won(r.amount)}</dd></div>
                            <div className="kv"><dt data-copy="TX-H22-03">{t("TX-H22-03")}</dt><dd><Pending id="O-05" /></dd></div>
                            <div className="kv"><dt data-copy="TX-H22-04">{t("TX-H22-04")}</dt><dd data-testid="payout">{won(r.payout)}</dd></div>
                            <div className="kv"><dt data-copy="TX-H22-05">{t("TX-H22-05")}</dt><dd>{B5.account}</dd></div>
                            <div className="kv"><dt data-copy="TX-H22-06">{t("TX-H22-06")}</dt><dd><Pending id="증빙" /></dd></div>
                          </dl>
                        </div>
                      );
                    })}
                  </div>
                  <div className="badges"><Pending id="지급 실패" /></div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SettlementsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
